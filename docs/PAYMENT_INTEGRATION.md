# Third-Party Payment Integration Guide (Subscriptions & Bookings)

Currently, Traveo's `POST /profile/subscription/subscribe` activates a **7-day free trial** directly in PostgreSQL (`subscriptions` table) without charging a real payment provider.

To accept real recurring payments, integrate **Stripe** (web/card) and/or **Google Play Billing** (Android in-app subscriptions):

## 1. Stripe Integration (Recommended for Card / Apple Pay / Google Pay)
1. **Install SDK**: `bun add stripe` in `traveo-api`.
2. **Environment Variables** (`.env`):
   - `STRIPE_SECRET_KEY`
   - `STRIPE_WEBHOOK_SECRET`
   - `STRIPE_PRICE_PRO_MONTHLY`
   - `STRIPE_PRICE_PRO_YEARLY`
3. **Checkout / PaymentIntent Flow**:
   - Replace direct activation in `ProfileService.subscribe(userId, plan)` with creating a Stripe Customer + Subscription (`trial_period_days: 7`, `payment_behavior: 'default_incomplete'`), returning `clientSecret` to the Android app.
   - Use **Stripe Android SDK (`PaymentSheet`)** on `UpgradeProScreen` to collect the card.
4. **Webhook Handler (`POST /webhooks/stripe`)**:
   - Verify signature with `stripe.webhooks.constructEvent`.
   - Handle `invoice.paid`, `customer.subscription.updated`, and `customer.subscription.deleted` to update `subscriptions.status`, `subscriptions.currentPeriodEnd`, and insert `receipts`.

## 2. Google Play Billing (Android Play Store Requirement)
If distributing on Google Play:
1. Add `com.android.billingclient:billing-ktx` to `Traveo/app/build.gradle.kts`.
2. Configure `pro_monthly` and `pro_yearly` base plans in **Google Play Console**.
3. Send the `purchaseToken` from `BillingClient` to `POST /profile/subscription/verify-play-purchase` and verify via **Google Play Developer API** (`purchases.subscriptionsv2.get`) before updating `subscriptions`.
