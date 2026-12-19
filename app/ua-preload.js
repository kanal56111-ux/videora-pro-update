// Veb oynalar (persist:flow / persist:ai / persist:web) uchun: sahifa skriptlari navigator.userAgentData orqali brauzerni tekshiradi.
// Electron'da u yerda «Google Chrome» yo'q — oddiy Chrome qiymatlari beriladi. Boshqa hech narsa o'zgarmaydi.
const { webFrame } = require("electron");
const full = process.versions.chrome || "130.0.0.0", major = full.split(".")[0];
const code = `(() => { try {
  const B = [{ brand: "Google Chrome", version: "${major}" }, { brand: "Chromium", version: "${major}" }, { brand: "Not/A)Brand", version: "24" }];
  const F = [{ brand: "Google Chrome", version: "${full}" }, { brand: "Chromium", version: "${full}" }, { brand: "Not/A)Brand", version: "24.0.0.0" }];
  const real = navigator.userAgentData;
  if (!real) return;
  const fake = { brands: B, mobile: real.mobile, platform: real.platform,
    getHighEntropyValues: async h => Object.assign(await real.getHighEntropyValues(h), { brands: B, fullVersionList: F, uaFullVersion: "${full}" }),
    toJSON: () => ({ brands: B, mobile: real.mobile, platform: real.platform }) };
  Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => fake, configurable: true });
} catch (e) {} })();`;
webFrame.executeJavaScript(code).catch(() => {});
