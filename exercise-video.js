var exerciseVideo = (function () {
  function address(value) {
    var text = (value || "").trim();
    if (!text || !/^(https?:\/\/|[\w-]+(?:\.[\w-]+)+(?=[:/?#]|$))/i.test(text)) return null;
    try {
      var url = new URL(/^https?:\/\//i.test(text) ? text : "https://" + text);
      if (!url.username && !url.password) return url;
    } catch (error) {
      return null;
    }
    return null;
  }

  function render(h, value, options) {
    var url = address(value);
    if (!url) return null;

    if (/\.(mp4|m4v|mov|webm|ogv)$/i.test(url.pathname) ||
        /^(res\.cloudinary\.com|firebasestorage\.googleapis\.com|storage\.googleapis\.com)$/.test(url.hostname)) {
      var message = h("div", {class: "video-error", role: "status", hidden: true, text: options.error});
      var video = h("video", {
        class: options.videoClass,
        controls: true,
        playsinline: true,
        preload: "metadata",
        "aria-label": options.title,
        onerror: function () {
          this.hidden = true;
          message.hidden = false;
        }
      });
      video.src = url.href;
      return h("div", {}, [video, message]);
    }

    return h("a", {
      class: options.linkClass,
      href: url.href,
      target: "_blank",
      rel: "noopener",
      referrerpolicy: "no-referrer"
    }, [options.icon, "Ver vídeo de execução"]);
  }

  return {render: render};
})();
