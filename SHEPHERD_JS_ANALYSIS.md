# Shepherd.js Implementation Analysis for GuEmLaAI Project

## Executive Summary

**Shepherd.js** is a lightweight, open-source JavaScript library designed for creating interactive guided tours and user onboarding flows. After reviewing the comprehensive documentation, **Shepherd.js is highly suitable for your GuEmLaAI project**, particularly for feature onboarding, product walkthroughs, and user education.

---

## 1. What is Shepherd.js?

### Definition

Shepherd.js is a **Digital Adoption Platform (DAP) and User Onboarding Service** that creates step-by-step guided tours highlighting specific UI elements and guiding users through application features.

### Core Purpose

- Create interactive product tours
- Guide new users through features
- Highlight specific UI elements sequentially
- Provide contextual help and information
- Improve user adoption and feature discovery

---

## 2. Key Features & Capabilities

### 2.1 Core Tour Features

✅ **Sequential Step Navigation**

- Define multiple steps in a tour
- Navigate forward/backward through steps
- Jump to specific steps programmatically
- Auto-advance based on user actions

✅ **Element Highlighting**

- Highlight individual elements with focus
- Support for multiple simultaneous highlights (`extraHighlights`)
- Modal overlay with opening around target elements
- Smooth scrolling to highlighted elements

✅ **Flexible Step Positioning**

- Positioning relative to target elements (top, bottom, left, right, auto)
- Smart auto-positioning with Floating UI
- Fallback to center-screen positioning if element not found
- Custom offset and padding configuration

✅ **Interactive Controls**

- Previous/Next/Skip buttons
- Custom button actions
- Conditional step display (`showOn` function)
- Complete/Cancel events

✅ **Advanced Behaviors**

- Modal overlays with interactive cutouts
- Keyboard navigation (arrow keys, ESC to exit)
- Lazy evaluation for dynamic elements
- Event-based step advancement (`advanceOn`)
- Before/After hooks for step lifecycle

### 2.2 Customization Options

✅ **Styling & Theming**

- Minimal default styles (easy to override)
- Custom CSS class injection
- Multiple tour instances with class prefixes
- Full control over appearance

✅ **Step Configuration**

- HTML/Text/Function-based content
- Custom button labels and actions
- Progress indicators
- Cancel/Complete/Hide behaviors
- Scroll behavior control

✅ **Framework Integration**

- React hooks pattern support
- Context/Provider pattern support
- Vue.js wrapper available
- Angular wrapper available
- Vanilla JavaScript support

---

## 3. Installation & Setup

### Installation

```bash
npm install shepherd.js --save
```

### CSS Styles

```javascript
import "shepherd.js/dist/css/shepherd.css";
```

### CDN Alternative

```html
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/shepherd.js@13.0.0/dist/esm/shepherd.mjs"
></script>
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/shepherd.js@13.0.0/dist/css/shepherd.css"
/>
```

### Package Size & Dependencies

- **Lightweight**: Minimal dependencies (only uses Floating UI for positioning)
- **Removed** body-scroll-lock dependency for size reduction
- Users can optionally add it themselves for scroll locking

---

## 4. React Implementation Patterns

### Pattern 1: Custom Hook Approach (RECOMMENDED FOR YOUR PROJECT)

```javascript
export const useShepherdTour = ({ tourOptions, steps }) => {
  const tourObject = useMemo(() => {
    const tourInstance = new Shepherd.Tour(tourOptions);
    tourInstance.addSteps(steps);
    return tourInstance;
  }, [tourOptions, steps]);

  return tourObject;
};

// Usage in component
const tour = useShepherdTour({
  tourOptions: { useModalOverlay: true },
  steps: [...stepDefinitions],
});

tour.start();
```

**Pros:**

- ✅ Reusable across components
- ✅ Clean separation of concerns
- ✅ Easy to manage multiple tours
- ✅ Works well with Next.js

### Pattern 2: Context/Provider Approach

```javascript
const ShepherdTourContext = React.createContext();
const shepherdTourInstance = new Shepherd.Tour();

// In App.tsx or root layout
<ShepherdTourContext.Provider value={shepherdTourInstance}>
  {children}
</ShepherdTourContext.Provider>;

// In components
const tour = useContext(ShepherdTourContext);
tour.start();
```

**Pros:**

- ✅ Global tour instance
- ✅ Accessible from any component
- ✅ Single source of truth

---

## 5. API Overview & Tour Configuration

### Basic Tour Creation

```javascript
const tour = new Shepherd.Tour({
  useModalOverlay: true,
  defaultStepOptions: {
    classes: "shadow-md bg-purple-dark",
    scrollTo: true,
  },
});
```

### Tour Options Reference

| Option               | Type             | Description                               |
| -------------------- | ---------------- | ----------------------------------------- |
| `useModalOverlay`    | Boolean          | Darkened overlay with interactive cutouts |
| `exitOnEsc`          | Boolean          | Allow ESC key to exit (default: true)     |
| `keyboardNavigation` | Boolean          | Arrow key navigation (default: true)      |
| `confirmCancel`      | Boolean/Function | Confirm before canceling tour             |
| `defaultStepOptions` | Object           | Default options for all steps             |
| `stepsContainer`     | Element          | Container for step elements               |
| `modalContainer`     | Element          | Container for modal overlay               |
| `tourName`           | String           | Name appended to tour ID                  |

### Step Configuration Example

```javascript
tour.addStep({
  id: "step-1",
  title: "Welcome to GuEmLaAI",
  text: "Let me show you how to get started",
  attachTo: {
    element: ".wardrobe-btn",
    on: "bottom",
  },
  buttons: [
    {
      text: "Back",
      action: tour.back,
      secondary: true,
    },
    {
      text: "Next",
      action: tour.next,
    },
  ],
  classes: "custom-step-class",
  highlightClass: "highlight-active",
  modalOverlayOpeningPadding: 10,
  scrollTo: true,
});
```

### Step Options Reference

| Option                       | Type                 | Description                        |
| ---------------------------- | -------------------- | ---------------------------------- |
| `id`                         | String               | Unique step identifier             |
| `title`                      | String               | Step title (h3)                    |
| `text`                       | String/HTML/Function | Step description content           |
| `attachTo`                   | Object               | Target element selector + position |
| `buttons`                    | Array                | Navigation buttons                 |
| `classes`                    | String               | Custom CSS classes                 |
| `highlightClass`             | String               | Class for highlighted element      |
| `scrollTo`                   | Boolean/Object       | Auto-scroll behavior               |
| `showOn`                     | Function             | Conditional display logic          |
| `beforeShowPromise`          | Promise              | Async before showing               |
| `advanceOn`                  | Object               | Auto-advance on event              |
| `extraHighlights`            | Array                | Additional elements to highlight   |
| `modalOverlayOpeningPadding` | Number               | Space around highlight             |

---

## 6. Tour Methods & Events

### Tour Methods

```javascript
// Navigation
tour.start(); // Begin tour
tour.next(); // Next step
tour.back(); // Previous step
tour.show(id); // Jump to step
tour.cancel(); // Exit tour

// Step Management
tour.addStep(options); // Add single step
tour.addSteps([steps]); // Add multiple steps
tour.removeStep(id); // Remove step
tour.getById(id); // Get step by ID

// Status
tour.isActive(); // Check if tour running
tour.getCurrentStep(); // Get current step
tour.complete(); // Mark complete

// Event Management
tour.on(event, handler);
tour.off(event, handler);
tour.once(event, handler);
```

### Tour Events

```javascript
// Available events
tour.on("show", ({ step, previous }) => {});
tour.on("hide", () => {});
tour.on("start", () => {});
tour.on("cancel", () => {});
tour.on("complete", () => {});
tour.on("active", () => {});
tour.on("inactive", () => {});
```

### Global Shepherd Events

```javascript
Shepherd.on("complete", handler);
Shepherd.off(event, handler);
Shepherd.activeTour; // Current active tour instance
```

---

## 7. Advanced Features

### 7.1 Multiple Element Highlighting

```javascript
tour.addStep({
  text: "Multiple elements can be highlighted",
  attachTo: { element: ".primary-target", on: "bottom" },
  extraHighlights: [".secondary-target", ".tertiary-target"],
});
```

### 7.2 Progress Indicator

```javascript
when: {
  show() {
    const currentStep = Shepherd.activeTour?.getCurrentStep();
    const stepIndex = Shepherd.activeTour?.steps.indexOf(currentStep) + 1;
    const totalSteps = Shepherd.activeTour?.steps.length;

    // Display: "1 of 5", "2 of 5", etc.
    console.log(`${stepIndex} of ${totalSteps}`);
  }
}
```

### 7.3 Conditional Step Display

```javascript
tour.addStep({
  showOn: () => {
    // Only show if element exists
    return document.querySelector(".dynamic-element") !== null;
  },
  // ... rest of config
});
```

### 7.4 Auto-Advance on User Action

```javascript
tour.addStep({
  id: "create-item",
  text: "Click the Create button",
  attachTo: { element: ".create-btn" },
  advanceOn: {
    selector: ".create-btn",
    event: "click",
  },
});
```

### 7.5 Lazy Element Evaluation

```javascript
tour.addStep({
  attachTo: {
    element: () => {
      // Function called during before-show phase
      return document.querySelector(".dynamic-element");
    },
    on: "bottom",
  },
});
```

### 7.6 Custom Offsets with Floating UI

```javascript
import { offset } from "@floating-ui/dom";

tour.addStep({
  floatingUIOptions: {
    middleware: [offset({ mainAxis: 0, crossAxis: 12 })],
  },
});
```

---

## 8. Potential Use Cases for GuEmLaAI

### 🎯 Use Case 1: Feature Onboarding

**Scenario**: New user first time using the platform

- Tour: Welcome → Wardrobe → Add Item → Create Outfit → Virtual Try-On → Referral Program
- Highlights: Each major feature with explanation
- Benefits: Reduce user confusion, improve feature adoption

### 🎯 Use Case 2: Referral Program Tour

**Scenario**: User learning about referral system

- Step 1: Explain referral program benefits
- Step 2: Highlight share buttons
- Step 3: Show QR code download
- Step 4: Display referral stats
- Benefits: Increase referral program awareness and usage

### 🎯 Use Case 3: AI Features Walkthrough

**Scenario**: User discovering AI capabilities

- Tour: GENERATE_CLEAN_GARMENT → AI Segmentation → Product-to-Model → Segment tools
- Highlights: Each AI tool with demonstration
- Benefits: Help users understand and utilize AI features

### 🎯 Use Case 4: Credit System Explanation

**Scenario**: First-time credit purchase/usage

- Tour: Credit overview → Purchase options → Usage tracking → Bonus programs
- Highlights: Credit cards and purchase flow
- Benefits: Improve understanding of monetization features

### 🎯 Use Case 5: Profile & Settings Guide

**Scenario**: User personalizing account

- Tour: Profile setup → Preferences → Social connections → Account security
- Highlights: Each settings section
- Benefits: Encourage profile completion

---

## 9. Integration with Your Tech Stack

### Next.js 15.5 Compatibility ✅

- Works with server/client components
- Use with `"use client"` directive
- Compatible with App Router

### React 19 Compatibility ✅

- Hooks support (useMemo, useState, useContext)
- Functional components
- Context API support

### Tailwind CSS Integration ✅

- Customize with Tailwind classes
- Easy to style shepherd elements
- DaisyUI can enhance styling

### TypeScript Support ✅

- Full TypeScript definitions available
- Type-safe configuration
- IDE autocomplete support

---

## 10. Styling & Customization

### Default Styling

- Minimal out-of-box styles
- Easy to override with custom CSS
- Works well with Tailwind CSS

### Custom Classes Example

```javascript
const tour = new Shepherd.Tour({
  defaultStepOptions: {
    classes:
      "shadow-lg bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl",
  },
});
```

### Class Prefix for Multiple Tours

```javascript
// Tour 1
const referralTour = new Shepherd.Tour({
  classPrefix: "referral-",
});

// Tour 2
const welcomeTour = new Shepherd.Tour({
  classPrefix: "welcome-",
});
```

---

## 11. Analytics & Tracking

Shepherd provides events for tracking:

```javascript
tour.on("show", ({ step }) => {
  // Track which step user is viewing
  trackEvent("tour_step_shown", { stepId: step.id });
});

tour.on("complete", () => {
  // Track tour completion
  trackEvent("tour_completed");
});

tour.on("cancel", () => {
  // Track tour abandonment
  trackEvent("tour_cancelled");
});
```

---

## 12. Performance Considerations

### Advantages

- ✅ **Lightweight**: ~25KB minified (small footprint)
- ✅ **Minimal Dependencies**: Only Floating UI for positioning
- ✅ **No Performance Impact**: Doesn't affect page rendering
- ✅ **Lazy Loading**: Load only when needed
- ✅ **Efficient DOM Manipulation**: Minimal repaints

### Best Practices

- Load tour only after user interaction (not on page load)
- Clean up tours with `destroy()` when leaving page
- Use memoization with `useMemo()` in React
- Debounce/throttle event listeners if needed

---

## 13. Browser Support

- ✅ Chrome/Chromium (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

---

## 14. Comparison with Alternatives

| Feature                | Shepherd.js  | Joyride  | Intro.js  |
| ---------------------- | ------------ | -------- | --------- |
| **Size**               | 25KB         | 45KB     | 30KB      |
| **React**              | Native hooks | Built-in | Plugin    |
| **Mobile**             | Good         | Good     | Fair      |
| **Customization**      | Excellent    | Good     | Good      |
| **Learning Curve**     | Low          | Medium   | Medium    |
| **Active Development** | ✅ Yes       | ✅ Yes   | ⚠️ Slower |

**Verdict for GuEmLaAI**: Shepherd.js is the best choice due to lightweight nature, excellent customization, and strong React integration.

---

## 15. Implementation Roadmap for GuEmLaAI

### Phase 1: Basic Integration

- [ ] Install package
- [ ] Create custom hook for tours
- [ ] Build welcome tour (5-7 steps)
- [ ] Test on desktop and mobile
- [ ] Gather user feedback

### Phase 2: Feature-Specific Tours

- [ ] Referral program tour
- [ ] AI features walkthrough
- [ ] Wardrobe management guide
- [ ] Credit system explanation

### Phase 3: Advanced Features

- [ ] Progress indicators
- [ ] Conditional tours based on user profile
- [ ] Analytics tracking
- [ ] A/B testing different tour flows

### Phase 4: Optimization

- [ ] Performance monitoring
- [ ] Mobile UX refinement
- [ ] Accessibility improvements
- [ ] Multi-language support

---

## 16. Potential Challenges & Solutions

### Challenge 1: Dynamic Element Timing

**Problem**: Tour target elements may not exist yet
**Solution**: Use lazy evaluation with `attachTo` callback

```javascript
attachTo: {
  element: () => document.querySelector(".dynamic-element");
}
```

### Challenge 2: Modal Overlay Performance

**Problem**: Modal overlay might be slow on complex pages
**Solution**: Use `useModalOverlay: false` for specific steps if needed

### Challenge 3: Mobile Responsiveness

**Problem**: Steps might not position well on small screens
**Solution**: Use responsive positioning and adjust with `floatingUIOptions`

### Challenge 4: Accessibility

**Problem**: Tour might not be keyboard accessible
**Solution**: Built-in keyboard navigation, ensure ARIA labels present

---

## 17. Documentation & Resources

### Official Documentation

- **Main Docs**: https://docs.shepherdjs.dev/
- **GitHub**: https://github.com/shepherd-pro/shepherd
- **NPM Package**: https://www.npmjs.com/package/shepherd.js
- **React Integration**: https://docs.shepherdjs.dev/recipes/react/

### Key Documentation Pages

1. Installation: https://docs.shepherdjs.dev/guides/install/
2. Usage & API: https://docs.shepherdjs.dev/guides/usage/
3. Styling: https://docs.shepherdjs.dev/guides/styling/
4. Cookbook (Examples): https://docs.shepherdjs.dev/recipes/cookbook/

---

## 18. Final Recommendation

### ✅ Shepherd.js is HIGHLY RECOMMENDED for GuEmLaAI because:

1. **Perfect Fit for Your Features**

   - Tour the AI segmentation feature
   - Guide users through referral program
   - Onboard new users to wardrobe management

2. **Excellent React/Next.js Support**

   - Native hooks pattern works with your stack
   - Type-safe with TypeScript
   - Lightweight and performant

3. **Customization & Flexibility**

   - Easy to style with Tailwind CSS
   - Multiple positioning options
   - Works with your existing UI

4. **User Experience Benefits**

   - Improves feature discovery
   - Reduces support tickets
   - Increases user engagement
   - Helps drive referral program adoption

5. **Easy Implementation**
   - Simple API
   - Well-documented
   - Low learning curve for team

### Recommended First Implementation

Start with a **Referral Program Tour** as a proof of concept:

- Easy to implement (5-6 steps)
- High business value (drives referrals)
- Good test case for tour structure
- Can be expanded to other features later

---

## 19. Code Example: Referral Program Tour for GuEmLaAI

```typescript
// hooks/useReferralTour.ts
import { useMemo } from "react";
import Shepherd from "shepherd.js";

export const useReferralTour = () => {
  return useMemo(() => {
    const tour = new Shepherd.Tour({
      useModalOverlay: true,
      defaultStepOptions: {
        classes: "shadow-lg bg-white rounded-xl",
        scrollTo: true,
      },
    });

    tour.addSteps([
      {
        id: "referral-welcome",
        title: "Share & Earn Rewards",
        text: "Invite friends and earn 50 credits for each successful referral!",
        attachTo: {
          element: ".invite-earn-header",
          on: "bottom",
        },
        buttons: [
          { text: "Skip", secondary: true, action: tour.cancel },
          { text: "Next", action: tour.next },
        ],
      },
      {
        id: "referral-link",
        title: "Your Referral Link",
        text: "Share this link with friends. Anyone who signs up with your link becomes your referral.",
        attachTo: {
          element: ".referral-link-container",
          on: "bottom",
        },
        buttons: [
          { text: "Back", secondary: true, action: tour.back },
          { text: "Next", action: tour.next },
        ],
      },
      {
        id: "share-options",
        title: "Multiple Ways to Share",
        text: "Copy the link or use the share button to send via social media, email, or messaging apps.",
        attachTo: {
          element: ".share-buttons",
          on: "bottom",
        },
        buttons: [
          { text: "Back", secondary: true, action: tour.back },
          { text: "Next", action: tour.next },
        ],
      },
      {
        id: "qr-code",
        title: "QR Code",
        text: "Share this QR code! Friends can scan it to join with your referral code.",
        attachTo: {
          element: '[data-tour="qr-button"]',
          on: "bottom",
        },
        buttons: [
          { text: "Back", secondary: true, action: tour.back },
          { text: "Next", action: tour.next },
        ],
      },
      {
        id: "referral-stats",
        title: "Track Your Rewards",
        text: "Monitor your referrals, completed signups, and earned credits here.",
        attachTo: {
          element: ".referral-stats-cards",
          on: "top",
        },
        buttons: [
          { text: "Back", secondary: true, action: tour.back },
          { text: "Done", action: tour.complete },
        ],
      },
    ]);

    return tour;
  }, []);
};

// Usage in component
export default function ReferralPage() {
  const referralTour = useReferralTour();

  const startTour = () => {
    referralTour.start();
  };

  return (
    <div>
      {/* Your content */}
      <button onClick={startTour}>Start Tour</button>
    </div>
  );
}
```

---

## Conclusion

**Shepherd.js is production-ready and perfectly suited for GuEmLaAI's feature onboarding needs.** Its lightweight nature, excellent React integration, and powerful customization options make it an ideal choice for creating interactive product tours and improving user adoption across your platform.

Start with a proof-of-concept Referral Program tour, then expand to other features as needed.
