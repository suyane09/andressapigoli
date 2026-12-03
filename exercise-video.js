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

  function youtubeId(url) {
    var parts = url.pathname.split("/");
    var id = "";
    if (url.hostname === "youtu.be") {
      id = parts[1];
    } else if (/^(?:(?:www|m|music)\.)?youtube\.com$|^(?:www\.)?youtube-nocookie\.com$/.test(url.hostname)) {
      id = parts[1] === "watch" ? url.searchParams.get("v") : "";
      if (["shorts", "embed", "live"].indexOf(parts[1]) !== -1) id = parts[2];
    }
    return typeof id === "string" && /^[\w-]{11}$/.test(id) ? id : "";
  }

  function render(h, value, options) {
    var url = address(value);
    if (!url) return null;
    var id = youtubeId(url);
    var link = h("a", {
      class: options.linkClass,
      href: id ? "https://www.youtube.com/watch?v=" + id : url.href,
      target: "_blank",
      rel: "noopener",
      referrerpolicy: "no-referrer"
    }, [options.icon, id ? "Abrir no YouTube" : "Ver vídeo de execução"]);

    if (id) {
      return h("div", {}, [
        h("iframe", {
          class: "exercise-embed",
          src: "https://www.youtube-nocookie.com/embed/" + id + "?playsinline=1",
          title: options.title,
          loading: "lazy",
          referrerpolicy: "strict-origin-when-cross-origin",
          allow: "encrypted-media; picture-in-picture; fullscreen",
          allowfullscreen: true
        }),
        link
      ]);
    }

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

    return link;
  }

  return {render: render};
})();
