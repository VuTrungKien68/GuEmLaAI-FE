# SignalR Event Mapping: Backend → Frontend

## 🔄 Updated Event Flow

The implementation now correctly matches the **actual backend SignalR events**:

---

## Backend Events → Frontend Listeners

### Event 1: Image Generation Count Update

**Backend sends:**

```csharp
await _hubContext.Clients.Group($"user_{userId}")
    .SendAsync("ReceiveImageGenerationCountUpdate", new
    {
        count = user?.TodayImageGeneratedCount ?? 0,
        timestamp = DateTime.UtcNow,
        type = "image_generation"
    });
```

**Frontend receives (Header.tsx):**

```typescript
newConnection.on(
  "ReceiveImageGenerationCountUpdate",
  (data: { count: number; timestamp: string; type: string }) => {
    console.log("📊 ReceiveImageGenerationCountUpdate received:", data);
    window.dispatchEvent(
      new CustomEvent("imageGenerationCountUpdated", { detail: data })
    );
  }
);
```

**AuthContext listens:**

```typescript
window.addEventListener("imageGenerationCountUpdated", (event) => {
  const data = (event as CustomEvent).detail;
  // Update: todayImageGeneratedCount = data.count
});
```

---

### Event 2: Model Picture Count Update

**Backend sends:**

```csharp
await _hubContext.Clients.Group($"user_{userId}")
    .SendAsync("ReceiveModelPictureCountUpdate", new
    {
        count = user?.TodayModelPictureCreatedCount ?? 0,
        timestamp = DateTime.UtcNow,
        type = "model_picture"
    });
```

**Frontend receives (Header.tsx):**

```typescript
newConnection.on(
  "ReceiveModelPictureCountUpdate",
  (data: { count: number; timestamp: string; type: string }) => {
    console.log("📊 ReceiveModelPictureCountUpdate received:", data);
    window.dispatchEvent(
      new CustomEvent("modelPictureCountUpdated", { detail: data })
    );
  }
);
```

**AuthContext listens:**

```typescript
window.addEventListener("modelPictureCountUpdated", (event) => {
  const data = (event as CustomEvent).detail;
  // Update: todayModelPictureCreatedCount = data.count
});
```

---

## 📋 Data Structure Mapping

### Backend Response Format:

```typescript
{
  count: number; // Current count value
  timestamp: string; // ISO 8601 timestamp
  type: "image_generation" | "model_picture"; // Event type
}
```

### Frontend User State Update:

```typescript
// Image Generation Count
todayImageGeneratedCount: data.count; // From "ReceiveImageGenerationCountUpdate"

// Model Picture Count
todayModelPictureCreatedCount: data.count; // From "ReceiveModelPictureCountUpdate"
```

---

## 🔗 Complete Flow Chain

```
Backend API (GEMINI_TRY_ON)
        ↓
[DB increments counter]
        ↓
[SignalR broadcasts ReceiveImageGenerationCountUpdate]
        ↓
Header.tsx (listens on connection)
        ↓
[window.dispatchEvent("imageGenerationCountUpdated")]
        ↓
AuthContext (listens on window)
        ↓
[setUser() with updated todayImageGeneratedCount]
        ↓
TryOnComponent (uses user context)
        ↓
[Display updated count: "X / 5"]
```

---

## ✅ Files Updated

1. **Header.tsx (lines 173-195)**

   - ✅ Removed: `ApiCountsUpdated` listener
   - ✅ Added: `ReceiveImageGenerationCountUpdate` listener
   - ✅ Added: `ReceiveModelPictureCountUpdate` listener
   - ✅ Broadcasts to window as custom events

2. **AuthContext.tsx (lines 77-130)**

   - ✅ Removed: `apiCountsUpdated` event listener
   - ✅ Added: `imageGenerationCountUpdated` event listener
   - ✅ Added: `modelPictureCountUpdated` event listener
   - ✅ Updates separate count fields based on event type
   - ✅ Syncs to localStorage

3. **TryOnComponent.tsx (no changes needed)**
   - ✅ Already uses `user.todayImageGeneratedCount`
   - ✅ Already uses `user.todayModelPictureCreatedCount`
   - ✅ Automatically receives updates via AuthContext

---

## 🧪 Testing the Flow

### Test: User Generates Try-On Image

1. Backend API processes GEMINI_TRY_ON request
2. Backend increments: `user.TodayImageGeneratedCount++`
3. Backend broadcasts: `ReceiveImageGenerationCountUpdate { count: 1 }`
4. Frontend Header receives on SignalR connection
5. Header broadcasts: `window.dispatchEvent("imageGenerationCountUpdated")`
6. AuthContext catches event and updates: `setUser({ todayImageGeneratedCount: 1 })`
7. TryOnComponent re-renders with new count
8. UI shows: "1 / 5 used" ✓

### Test: User Generates Model Picture

1. Backend API processes GEMINI_MODEL_ENHANCE request
2. Backend increments: `user.TodayModelPictureCreatedCount++`
3. Backend broadcasts: `ReceiveModelPictureCountUpdate { count: 1 }`
4. Frontend Header receives on SignalR connection
5. Header broadcasts: `window.dispatchEvent("modelPictureCountUpdated")`
6. AuthContext catches event and updates: `setUser({ todayModelPictureCreatedCount: 1 })`
7. TryOnComponent re-renders with new count
8. UI shows: "1 / 1 used" ✓

---

## 🔍 Debugging Console Logs

When testing, watch for these logs in the browser console:

**Header.tsx:**

```
📊 ReceiveImageGenerationCountUpdate received from backend: {count: 1, timestamp: "2025-11-19T10:30:00Z", type: "image_generation"}
```

**AuthContext.tsx:**

```
🔄 AuthContext received imageGenerationCountUpdated: {count: 1, timestamp: "2025-11-19T10:30:00Z", type: "image_generation"}
💾 Updated todayImageGeneratedCount in localStorage
```

---

## 🎯 Key Points

| Item                       | Value                                        |
| -------------------------- | -------------------------------------------- |
| **Image Generation Event** | `ReceiveImageGenerationCountUpdate`          |
| **Model Picture Event**    | `ReceiveModelPictureCountUpdate`             |
| **Data Field**             | `.count` (not `.todayImageGeneratedCount`)   |
| **Broadcast Method**       | Custom events via `window.dispatchEvent()`   |
| **AuthContext Updates**    | Separate listeners for each event            |
| **localStorage Sync**      | Yes, after each update                       |
| **Decoupled**              | Yes, Header broadcasts, AuthContext consumes |

---

## 🚀 Ready for Testing

The implementation is now **correctly aligned with backend SignalR events**:

- ✅ Listens to correct event names
- ✅ Extracts correct data fields
- ✅ Updates correct user properties
- ✅ No TypeScript errors
- ✅ No compilation errors
- ✅ Ready for end-to-end testing
