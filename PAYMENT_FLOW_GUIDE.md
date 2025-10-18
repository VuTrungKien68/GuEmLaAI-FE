# Payment Processing Flow Guide

## ⚠️ CRITICAL: Why Backend Process Endpoint Must Be Called

**Without calling `/api/payment/process`, credits will NEVER be awarded!**

Since there's no webhook configured, the `/api/payment/process` endpoint is the **ONLY** way to:
1. Update payment status from PENDING → PAID in database
2. Award credits to user's account via CreditService

## Current Configuration ✅

### Frontend (Already Configured)
```typescript
// credit-packs/page.tsx
returnUrl: `${API.CONFIG.BASE_URLS.BACKEND}/api/payment/process`,
cancelUrl: `${API.CONFIG.BASE_URLS.BACKEND}/api/payment/process`,
```

This ensures PayOS redirects to the **backend** after payment, which triggers credit processing.

## Backend Changes Required

Update your `PaymentController.cs` to redirect back to frontend after processing:

```csharp
// PayOS Return URL endpoint - handles redirects with query parameters
[HttpGet("process")]
public async Task<IActionResult> PaymentReturnUrl(
    [FromQuery] string code,
    [FromQuery] string id,
    [FromQuery] bool cancel,
    [FromQuery] string status,
    [FromQuery] long orderCode)
{
    // Frontend URL for redirects
    var frontendUrl = _configuration["Frontend:BaseUrl"] ?? "http://localhost:3000";
    
    try
    {
        // Payment failed
        if (code != "00")
        {
            return Redirect($"{frontendUrl}/credit-packs?status=failed&orderCode={orderCode}");
        }

        // Payment cancelled
        if (cancel)
        {
            return Redirect($"{frontendUrl}/credit-packs?status=cancelled&orderCode={orderCode}");
        }

        var payment = await _payOSService.GetPaymentInfoFromDbAsync(orderCode);
        var paymentInfo = await _payOSService.GetPaymentInfoFromSourceAsync(orderCode);
        
        // Verify payment info matches
        if (paymentInfo == null || status != paymentInfo.status)
        {
            return Redirect($"{frontendUrl}/credit-packs?status=failed&orderCode={orderCode}");
        }

        if (payment != null)
        {
            // ⭐ CRITICAL: This updates payment status AND awards credits
            await _payOSService.UpdatePaymentInfoAsync(orderCode, status);
            
            // Redirect to success page
            return Redirect($"{frontendUrl}/credit-packs?status=success&orderCode={orderCode}");
        }
        
        return Redirect($"{frontendUrl}/credit-packs?status=failed&orderCode={orderCode}");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Payment processing error: {ex.Message}");
        return Redirect($"{frontendUrl}/credit-packs?status=failed&orderCode={orderCode}");
    }
}
```

## Add to appsettings.json

```json
{
  "Frontend": {
    "BaseUrl": "http://localhost:3000"
  }
}
```

## The Complete Flow

```
┌─────────────┐
│   User      │
│  Clicks     │ 1. Purchase credit pack
│  "Purchase" │────────────────────────────┐
└─────────────┘                            │
                                           ▼
                                ┌──────────────────────┐
                                │   Frontend           │
                                │  Creates payment     │
                                │  link with:          │
                                │  returnUrl =         │
                                │  backend/api/        │
                                │  payment/process     │
                                └──────────┬───────────┘
                                           │ 2. Payment link
                                           ▼
                                ┌──────────────────────┐
                                │   PayOS              │
                                │  User completes      │
                                │  payment             │
                                └──────────┬───────────┘
                                           │ 3. Redirect with
                                           │    payment result
                                           ▼
                                ┌──────────────────────┐
                                │   Backend            │
                                │  /api/payment/       │
                                │  process             │
                                │                      │
                                │  ✅ Verify payment   │
                                │  ✅ Update DB        │
                                │  ✅ Award credits    │
                                └──────────┬───────────┘
                                           │ 4. Redirect to
                                           │    frontend
                                           ▼
                                ┌──────────────────────┐
                                │   Frontend           │
                                │  /credit-packs?      │
                                │  status=success      │
                                │                      │
                                │  ✅ Show message     │
                                │  ✅ Refresh balance  │
                                └──────────────────────┘
```

## URL Parameters

Frontend handles these query parameters from backend redirect:

- `?status=success&orderCode=123456` - Payment successful, credits awarded
- `?status=failed&orderCode=123456` - Payment failed
- `?status=cancelled&orderCode=123456` - User cancelled payment

## Testing Steps

1. ✅ Update `PaymentController.cs` with redirect logic
2. ✅ Add `Frontend:BaseUrl` to appsettings.json
3. ✅ Restart backend server
4. ✅ Frontend already configured (no changes needed)
5. 🧪 Test purchase flow:
   - Click "Purchase Now" on any credit pack
   - Complete payment on PayOS page
   - Verify redirect back to credit-packs page
   - Check success message displays
   - Check credit balance increased
   - Verify payment status changed to PAID in database

## Verify Credit Awarding

After successful payment, check:

1. **Credits table** - User's AvailableToken should increase
2. **CreditTransactions table** - New PURCHASE transaction record
3. **Payments table** - Payment status changed from PENDING to PAID
4. **Frontend balance** - Should show updated credit count

## Common Issues

### Issue: Credits not awarded after payment
**Cause:** Backend `/process` endpoint not being called
**Solution:** Verify returnUrl points to backend, not frontend

### Issue: User sees blank page after payment
**Cause:** Backend not redirecting to frontend
**Solution:** Add `Redirect()` instead of `Ok()` in backend controller

### Issue: Success message not showing
**Cause:** Query parameters not being passed correctly
**Solution:** Check backend redirect includes `?status=success&orderCode={orderCode}`
