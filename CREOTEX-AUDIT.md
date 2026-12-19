# CreotexShop — e-commerce launch audit

**निर्णय:** सामान्य खरीदारी के लिए production sign-off रोकें। Catalog और database ने जवाब दिया, लेकिन order ownership, CAD download credentials, stock reservation और payment confirmation में release blockers मिले। COD चालू करने पर भी ownership, stock और duplicate-order समस्याएँ पहले हल करनी होंगी।

## क्या जाँचा गया

Audit मौजूदा working tree पर है, जिसमें uncommitted changes भी हैं। React/Vite storefront और admin, Express routes/controllers, Mongoose models, API client, checkout, CAD/media handling, package locks और deployment configuration शामिल हैं। `frontend/src`, `backend` और `scripts` के 99 JS/JSX/CJS modules और 4 stylesheets parse हुए। 254 literal relative import references resolve हुए। यह syntax/import check है। हर branch या हर screen का functional test नहीं हुआ।

## API connection — वास्तविक परिणाम

Read-only requests में Origin `https://www.creotex.shop` भेजा गया। दोनों servers ने उसी origin के लिए CORS header लौटाया। Remote column frontend के **hardcoded default Render host** का है। Deployed frontend में environment override हो सकता है।

| Request | Local port 5000 | Configured Render host |
|---|---|---|
| GET /api/health | 200, MongoDB Connected | 200, MongoDB Connected |
| GET /api/products?limit=1 | 200, एक record | 200, एक record |
| GET /api/settings/version | 200 | **404** |
| GET /api/orders/my-orders, बिना token | 401 | 401 |

**Deployment mismatch:** client version endpoint पर निर्भर है और local router इसे उपलब्ध कराता है। Render पर इसी path के लिए route/build parity और frontend की deployed API base URL जाँचें। Release acceptance में दोनों deployments के लिए settings-version contract रखें। प्रमाण: `frontend/src/services/api.js`, `backend/routes/settingsRoutes.js`।

## Release blockers

| प्राथमिकता | Finding और असर | सुधार और acceptance check |
|---|---|---|
| P0 | **Admin CAD downloads.** Download helper absolute HTTP(S) URL स्वीकार करके उसके साथ वर्तमान Bearer token भेजता है। Admin order screen file reference को order configuration से लेती है। इससे privileged credential गलत origin को जा सकता है। `frontend/src/services/api.js:350–371`, `frontend/src/components/admin/AdminOrderDetailModal.jsx:71` | Server-issued file ID से trusted API download path बनाएँ। External storage के लिए short-lived download URL अलग रखें। Acceptance: authorization header केवल approved API origin और download path को मिले। |
| P0 | **Order privacy.** Order history और detail access account ID के साथ shipping/contact email match को भी ownership मानते हैं। Public registration में token जारी करने से पहले email ownership verification नहीं मिली। Shipping email order form का input है। गलत खाते में order details और address दिख सकते हैं। `backend/controllers/orderController.js:277–365`, `backend/controllers/authController.js:23–80` | Authenticated orders को immutable user ID से authorize करें। पुराने guest orders के लिए अलग verified claim flow रखें। दो staging accounts और समान contact email पर दोनों list/detail isolation जाँचें। |
| P0 | **Order, stock और coupon एक साथ commit नहीं होते।** Coupon usage पहले बढ़ता है। Order save होने के बाद conditional stock deduction होता है जिसका no-match result जाँचा नहीं जाता। Inventory error पर भी success लौटता है। `backend/controllers/orderController.js:155–174,232–270` | एक transaction या durable reservation workflow अपनाएँ। SKU quantities aggregate करें और हर reservation का result जाँचें। अंतिम एक unit पर concurrent orders में केवल एक confirmed order बने। असफल order stock/coupon न खाए। |
| P0 for prepaid | **Payment selection है, collection confirmation अधूरी है।** Checkout UPI, card और net banking चुनने देता है, फिर order बनाता है। Server उसे Pending payment और Processing order के साथ save करता है। Registered routes में payment-provider confirmation/webhook flow नहीं मिला। `frontend/src/components/modals/CheckoutModal.jsx:213–273`, `backend/controllers/orderController.js:190–232`, `backend/server.js` | Prepaid fulfillment को provider-confirmed settlement से जोड़ें। Failed, delayed, repeated callback और refund को provider sandbox में जाँचें। तब तक केवल वास्तव में समर्थित payment methods दिखाएँ। |
| P1 | **Custom print price.** Standard catalog price server से आता है, लेकिन custom job में client-supplied price पर केवल numeric range check है। यह approved manufacturing quote की पुष्टि नहीं करता। `backend/controllers/orderController.js:123–135` | Server पर model, material, quantity और expiry से बँधा quote बनाएं। Checkout केवल valid quote ID स्वीकार करे और approved price से order बनाए। |
| P1 | **Duplicate orders और environment crossover.** Client button केवल current submission रोकता है। API wrapper local network error पर वही request body और headers remote API को दोबारा भेज सकता है। Create-order में persisted idempotency key नहीं दिखी। `frontend/src/services/api.js:60–84`, `frontend/src/components/modals/CheckoutModal.jsx:213`, `backend/controllers/orderController.js:13` | Environment pin करें। Mutations का automatic cross-environment retry हटाएँ। Checkout attempt पर unique key रखें। Lost response के बाद retry पर वही order लौटना चाहिए। |

## Dependencies

दोनों package locks पर npm registry audit चला। Counts npm की package-level severity हैं, deployed compromise का प्रमाण नहीं।

| Lockfile | सभी dependencies | Production dependencies only |
|---|---|---|
| Backend | 11 — 3 critical, 3 high, 5 moderate | **8 — 3 critical, 2 high, 3 moderate** |
| Frontend | 3 — 1 critical, 1 high, 1 moderate | **0 reported** |

Backend critical entries: `mongoose`, `mongodb`, `proxy-addr`। Frontend critical entry: `vite` (build/dev tooling)। Compatible fixed versions और dependency chains review करें, lockfiles update करें, फिर audit और staging regression दोबारा चलाएँ।

## Catalog, architecture और operations

| Finding | असर और अगला कदम |
|---|---|
| Storefront एक बार में 200 products माँगता है। Backend भी प्रति page 200 पर cap करता है और totalPages लौटाता है। `CartContext.jsx:1014`, `productController.js:78–101` | Catalog बढ़ने पर बाद के products browsing/search से छूट सकते हैं। Server pagination को UI से जोड़ें। 201वें product पर browse और search acceptance रखें। |
| Static scan में 13 अलग referenced image paths के लिए local public file नहीं मिली, कुल 58 literal references। उदाहरण: `FilamentSection.jsx:68,105`। | Dynamic media होने पर कुछ cards ठीक दिख सकते हैं। Missing media और failed cover दोनों के लिए उपलब्ध fallback दें और fresh catalog load जाँचें। |
| Orders list बिना pagination पूरी collection पढ़ती है। `orderController.js:300–329`। CartContext auth, cart, catalog, admin writes और cache refresh एक साथ संभालता है। | Order volume पर admin load बढ़ेगा। Orders paginate करें और API/cache state को domain के अनुसार अलग करें। |
| Health endpoint disconnected DB के लिए भी success-shaped HTTP response देता है। `backend/server.js:153–172`। | Liveness और readiness अलग करें। DB unavailable पर readiness 503 और checkout alert सत्यापित करें। |
| API token localStorage में है। `frontend/src/services/api.js:27`। CAD upload public है, per-file limits हैं, files disk पर लिखी जाती हैं। `backend/routes/uploadRoutes.js:104–145`, `slicerRoutes.js:18–28`। | Session lifetime/revocation review करें। CAD files के लिए job ownership, storage quotas, expiry, persistent storage और restore जाँचें। Workspace D: पर लगभग 28 GiB free मिला। Hosting disk और MongoDB quota अलग मापने होंगे। |
| Newsletter subscription browser localStorage तक जाती है। `frontend/src/components/layout/Footer.jsx:67–75`। Shipping reference order creation पर locally generated है। `orderController.js:195–222`। | Newsletter को वास्तविक subscriber service से जोड़ें। Merchant-assigned reference और वास्तविक carrier AWB को अलग दिखाएँ। |
| Order status update enum जाँचता है, लेकिन permitted transitions तथा cancellation पर stock/coupon reversal नहीं मिला। Admin delete सीधे order हटाता है। `orderController.js:442–501`। | Cancellation, return, refund और partial refund के लिए जिम्मेदारी और state transitions तय करें। Financial history preserve करें और reversals idempotent बनाएं। |

## मौजूद controls और बाकी verification

Public signup customer role लागू करता है। Protected routes DB से current account/role लेते हैं। Catalog writes और media management पर admin middleware है। Standard catalog totals, shipping और coupon discount backend फिर से calculate करता है। Public tracking route response fields चुनता है। इन controls का source review हुआ है।

**Staging release gate:** दो disposable customer accounts, एक restricted staff account, एक admin, test inventory और payment sandbox पर registration/recovery, login/logout, order isolation, stock contention, retry, refund, variant pricing, CAD upload/download और admin permissions चलाएँ। Order confirmation/invoice delivery, actual carrier tracking, backup restore और mobile checkout भी verify करें। Package scripts में automated test command नहीं मिली। इस audit ने वास्तविक customer order, payment, email, refund या admin mutation नहीं किया। Production browser-to-API flow, private hosting settings, backup health और authenticated end-to-end paths को अभी sign-off नहीं मिला है।
