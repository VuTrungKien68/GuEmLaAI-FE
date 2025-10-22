using GuEmLaAI.BusinessObjects.Models;
using GuEmLaAI.BusinessObjects.RequestModels.Payment;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Net.payOS;
using Net.payOS.Types;

namespace GuEmLaAI.Services
{
    public class PaymentService
    {
        private readonly PayOS _payOS;
        private readonly GuEmLaAiContext _context;
        private readonly IConfiguration _configuration;
        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly IServiceProvider _serviceProvider;
        private readonly CreditService _creditService;

        public PaymentService(IConfiguration configuration, GuEmLaAiContext context,
        IHttpContextAccessor httpContextAccessor, IServiceProvider serviceProvider, CreditService creditService)
        {
            _configuration = configuration;
            _context = context;
            _httpContextAccessor = httpContextAccessor;
            _serviceProvider = serviceProvider;
            _creditService = creditService;

            var clientId = _configuration["PayOS:ClientId"];
            var apiKey = _configuration["PayOS:ApiKey"];
            var checksumKey = _configuration["PayOS:ChecksumKey"];
            _payOS = new PayOS(clientId!, apiKey!, checksumKey!);
        }

        public async Task<CreatePaymentResult> CreatePaymentLinkAsync(PaymentRequest request, int userId)
        {
            try
            {
                var orderCode = long.Parse(DateTimeOffset.Now.ToString("ffffff"));

                var items = request.Items.Select(item =>
                    new ItemData(item.Name, item.Quantity, item.Price)).ToList();

                int expirationDuration = 10;

                var expirationTime = DateTimeOffset.Now.AddMinutes(expirationDuration).ToUnixTimeSeconds();

                // Calculate credits that will be awarded for this payment
                var creditsToAward = _creditService.CalculateCreditsFromPayment(request.Amount);

                var paymentLinkRequest = new PaymentData(
                    orderCode: orderCode,
                    amount: request.Amount,
                    description: request.Description,
                    items: items,
                    returnUrl: request.ReturnUrl ?? _configuration["PayOS:Domain"] + "api/payment/process",
                    cancelUrl: request.CancelUrl ?? _configuration["PayOS:Domain"] + "api/payment/process",
                    expiredAt: (int)expirationTime
                );

                var response = await _payOS.createPaymentLink(paymentLinkRequest);

                // Save payment to database with credits information
                var payment = new Payment
                {
                    OrderCode = orderCode,
                    Amount = request.Amount,
                    Description = request.Description,
                    Status = "PENDING",
                    PaymentUrl = response.paymentLinkId,
                    CheckoutUrl = response.checkoutUrl,
                    CreatedAt = DateTime.UtcNow,
                    UserId = userId
                    //CreditsAwarded = creditsToAward
                };

                _context.Payments.Add(payment);
                await _context.SaveChangesAsync();
                // Set up automatic expiration timer
                _ = Task.Run(async () =>
                {
                    await Task.Delay(TimeSpan.FromMinutes(expirationDuration));
                    await ExpirePaymentIfStillPendingAsync(orderCode);
                });
                Console.WriteLine(response);
                return response;
            }
            catch (Exception ex)
            {
                // Log the error
                Console.WriteLine($"Error creating payment link: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                throw;
            }
        }

        public async Task<List<Payment>> GetPaymentsAsync(int userId, string? status = null)
        {
            try
            {
                var query = _context.Payments
                    //.Include(p => p.User)
                    .AsQueryable();

                query = query.Where(p => p.UserId == userId);
                if (!string.IsNullOrEmpty(status))
                {
                    query = query.Where(p => p.Status == status);
                }

                return await query
                    .OrderByDescending(p => p.CreatedAt)
                    .ToListAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error retrieving payment records: {ex.Message}");
                throw;
            }
        }

        private async Task ExpirePaymentIfStillPendingAsync(long orderCode)
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var context = scope.ServiceProvider.GetRequiredService<GuEmLaAiContext>();

                var payment = await context.Payments
                    .FirstOrDefaultAsync(p => p.OrderCode == orderCode && p.Status == "PENDING");

                if (payment != null)
                {
                    payment.Status = "EXPIRED";
                    await context.SaveChangesAsync();
                    Console.WriteLine($"Payment {orderCode} automatically expired");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error expiring payment {orderCode}: {ex.Message}");
            }
        }

        public async Task<Payment?> GetPaymentInfoFromDbAsync(long orderCode)
        {
            var payment = await _context.Payments
                .FirstOrDefaultAsync(p => p.OrderCode == orderCode);

            return payment;
        }

        public async Task<bool> UpdatePaymentInfoAsync(long orderCode, string status)
        {
            try
            {
                // Update payment status in database
                var payment = await _context.Payments
                    .FirstOrDefaultAsync(p => p.OrderCode == orderCode);

                if (payment != null)
                {
                    payment.Status = status;
                    if (payment.PaidAt == null && status == "PAID")
                    {
                        payment.PaidAt = DateTime.UtcNow;

                        // Award credits when payment is completed
                        if (payment.UserId.HasValue)
                        {
                            // Calculate credits based on payment amount
                            var creditsToAward = _creditService.CalculateCreditsFromPayment(payment.Amount);
                            
                            // Add credits and link to payment record
                            await _creditService.AddCreditsAsync(
                                payment.UserId.Value,
                                creditsToAward,
                                $"Credit purchase from payment #{orderCode}",
                                payment.Id, // Link to payment ID
                                $"PAYMENT_{orderCode}" // Reference ID for tracking
                            );
                        }
                    }
                    await _context.SaveChangesAsync();
                }
                return true;

            }
            catch (Exception)
            {
                return false;
            }
        }

        public async Task<Payment?> GetPaymentInfoFromDBAsync(long orderCode)
        {
            return await _context.Payments
                .FirstOrDefaultAsync(p => p.OrderCode == orderCode);
        }

        public async Task<PaymentLinkInformation> GetPaymentInfoFromSourceAsync(long orderCode)
        {
            return await _payOS.getPaymentLinkInformation(orderCode);
        }

        public async Task<PaymentLinkInformation> CancelPaymentAsync(long orderCode, string? cancellationReason = null)
        {
            var result = await _payOS.cancelPaymentLink(orderCode, cancellationReason);

            // Update payment status in database
            var payment = await _context.Payments
                .FirstOrDefaultAsync(p => p.OrderCode == orderCode);

            if (payment != null)
            {
                payment.Status = "CANCELLED";
                await _context.SaveChangesAsync();
            }

            return result;
        }

        //// PayOS webhook verification and processing
        //public async Task<bool> ProcessWebhookAsync(WebhookType webhookBody, string signature)
        //{
        //    try
        //    {
        //        // Verify webhook signature using PayOS library
        //        var webhookData = _payOS.verifyPaymentWebhookData(webhookBody);

        //        if (webhookData != null)
        //        {
        //            // Update payment status in database
        //            var payment = await _context.Payments
        //                .FirstOrDefaultAsync(p => p.OrderCode == webhookData.orderCode);

        //            if (payment != null)
        //            {
        //                payment.Status = webhookData.code == "00" ? "PAID" : "FAILED";
        //                if (webhookData.code == "00" && payment.PaidAt == null)
        //                {
        //                    payment.PaidAt = DateTime.UtcNow;

        //                    // Award credits when payment is completed
        //                    if (payment.CreditsAwarded.HasValue && payment.CreditsAwarded > 0 && payment.UserId.HasValue)
        //                    {
        //                        await _creditService.AddCreditsAsync(
        //                            payment.UserId.Value,
        //                            payment.CreditsAwarded.Value,
        //                            $"Credit purchase from payment #{webhookData.orderCode}",
        //                            webhookData.orderCode
        //                        );
        //                    }
        //                }
        //                await _context.SaveChangesAsync();
        //                return true;
        //            }
        //        }
        //        return false;
        //    }
        //    catch (Exception)
        //    {
        //        return false;
        //    }
        //}
    }
}
