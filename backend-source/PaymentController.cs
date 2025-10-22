using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using GuEmLaAI.Services;
using GuEmLaAI.BusinessObjects.RequestModels.Payment;
using Net.payOS.Types;
using System.Security.Claims;
using System.Text;
using GuEmLaAI.BusinessObjects.Models;

namespace GuEmLaAI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PaymentController : ControllerBase
    {
        private readonly PaymentService _payOSService;

        public PaymentController(PaymentService payOSService)
        {
            _payOSService = payOSService;
        }

        [HttpPost("create-embedded-payment-link")]
        public async Task<ActionResult<CreatePaymentResult>> CreatePaymentLink([FromBody] PaymentRequest request, int userId)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(new { message = "Invalid request data" });
            }

            try
            {
                var result = await _payOSService.CreatePaymentLinkAsync(request, userId);
                return Ok(result);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error creating payment link: {ex.Message}");
                return BadRequest(new { message = $"Error creating payment link: {ex.Message}" });
            }
        }



        // Combined info endpoint - handles both API calls and browser redirects
        [HttpGet("source-info")]
        public async Task<ActionResult<PaymentLinkInformation>> GetPaymentInfoFromSource([FromQuery] long orderCode)
        {
            try
            {
                var result = await _payOSService.GetPaymentInfoFromSourceAsync(orderCode);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return NotFound(new { message = $"Error getting payment info: {ex.Message}" });
            }
        }

        // PayOS webhook - PROPERLY VERIFIED using PayOS library
        //[HttpPost("webhook")]
        //public async Task<IActionResult> PaymentWebhook()
        //{
        //    try
        //    {
        //        // Read the raw request body
        //        using var reader = new StreamReader(Request.Body, Encoding.UTF8);
        //        string webhookBodyString = await reader.ReadToEndAsync();
        //        WebhookType webhookBody = System.Text.Json.JsonSerializer.Deserialize<WebhookType>(webhookBodyString);

        //        // Get the signature from headers
        //        var signature = Request.Headers["X-PayOS-Signature"].FirstOrDefault();
                
        //        // Process webhook using PayOS verification
        //        var isValid = await _payOSService.ProcessWebhookAsync(webhookBody, signature ?? "");
                
        //        if (isValid)
        //        {
        //            return Ok();
        //        }
        //        else
        //        {
        //            return BadRequest(new { message = "Invalid webhook" });
        //        }
        //    }
        //    catch (Exception ex)
        //    {
        //        return BadRequest(new { message = ex.Message });
        //    }
        //}

        // PayOS Return URL endpoint - handles redirects with query parameters
        [HttpGet("process")]
        public async Task<IActionResult> PaymentReturnUrl(
            [FromQuery] string code,
            [FromQuery] string id,
            [FromQuery] bool cancel,
            [FromQuery] string status,
            [FromQuery] long orderCode)
        {
            try
            {
                if (code != "00")
                {
                    return BadRequest(new { message = "Payment Failed" });
                }

                var payment = await _payOSService.GetPaymentInfoFromDbAsync(orderCode);
                var paymentInfo = await _payOSService.GetPaymentInfoFromSourceAsync(orderCode);
                
                if (paymentInfo == null || status != paymentInfo.status)
                {
                    return BadRequest(new { message = "Info mismatched" });
                }

                if (payment != null)
                {
                    await _payOSService.UpdatePaymentInfoAsync(orderCode, status);
                    return Ok(new { 
                        message = $"{orderCode}: {status}",
                        code = code,
                        transactionId = id
                    });
                }
                
                return NotFound(new { message = "Payment not found", orderCode });
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = $"Error processing payment return: {ex.Message}" });
            }
        }

        [HttpGet("list")]
        public async Task<ActionResult<List<Payment>>> GetPayments(
            [FromQuery] int userId, 
            [FromQuery] string? status = null)
        {
            try
            {
                var payments = await _payOSService.GetPaymentsAsync(userId, status);
                return Ok(payments);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error retrieving payments: {ex.Message}");
                return BadRequest(new { message = $"Error retrieving payments: {ex.Message}" });
            }
        }
    }
}