(() => {
  if (location.origin !== 'https://vision.atrn.ai' || window.top !== window.self) return;
  const tag = document.createElement('script');
  tag.async = true;
  tag.referrerPolicy = 'origin';
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=G-T7XZKJSKEY';
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', 'G-T7XZKJSKEY', {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: location.origin + location.pathname,
    page_referrer: document.referrer.split(/[?#]/)[0]
  });
  document.head.appendChild(tag);
  const notice = document.createElement("p");
  notice.setAttribute("translate", "no");
  notice.style.cssText = "margin:16px auto;padding:0 16px;max-width:76ch;font:normal 13px/1.6 system-ui;text-align:center;color:inherit";
  const update = () => {
    const lang = document.documentElement.lang.split("-")[0];
    notice.textContent = ({
      ko: "Google Analytics로 페이지 방문을 집계합니다. 영상, 이미지와 분석 결과는 전송하지 않습니다.",
      ja: "Google Analytics でページの閲覧を集計します。映像・画像・解析結果は送信しません。",
    })[lang] || "Google Analytics counts page visits. Video, images and analysis results are never sent to Analytics.";
  };
  update();
  document.body.appendChild(notice);
  new MutationObserver(update).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
