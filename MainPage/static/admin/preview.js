/* Decap CMS visual previews: mirrors Eleventy section + project card layouts */
(function () {
  var h = window.h;
  var CMS = window.CMS;
  var createClass = window.createClass;

  function getData(entry) {
    return entry.get("data") ? entry.get("data").toJS() : {};
  }

  // Pages edited in the visual editor keep their body in `visual_page`.
  // Overlay it on the legacy fields so previews always match what will publish.
  function withVisualPage(data) {
    var visual = data && data.visual_page;
    if (!visual || typeof visual !== "object") return data;
    var merged = Object.assign({}, data);
    Object.keys(visual).forEach(function (key) {
      if (key !== "version") merged[key] = visual[key];
    });
    return merged;
  }

  function renderPageBasics(data, getAssetFn) {
    var heading = data.page_heading;
    var content = data.page_content;
    var image = getAsset(getAssetFn, data.page_image);
    if (!heading && !content && !image) return null;
    return h(
      "div",
      { className: "cms-preview__page-basics" },
      heading ? h("h1", { className: "cms-preview__page-heading" }, heading) : null,
      h(
        "div",
        { className: "cms-preview__image-text" + (data.page_image_position === "left" ? " is-image-left" : "") },
        h("div", {
          className: "txt-large w-richtext",
          dangerouslySetInnerHTML: { __html: content || "" },
        }),
        image ? h("img", { className: "cms-preview__img", src: image, alt: data.page_image_alt || "" }) : null
      )
    );
  }

  function getAsset(getAsset, path) {
    if (!path) return null;
    try {
      var asset = getAsset(path);
      return asset ? asset.toString() : path;
    } catch (e) {
      return path;
    }
  }

  function rich(html) {
    if (!html) return null;
    return h("div", {
      className: "txt-large w-richtext",
      dangerouslySetInnerHTML: { __html: html },
    });
  }

  function renderSection(section, getAssetFn) {
    if (!section || !section.type) return null;
    switch (section.type) {
      case "design":
        return h("div", { dangerouslySetInnerHTML: { __html: window.CALDesign.render(section) } });
      case "home_masthead":
        return h("section", { className: "section home-masthead", style: { background: "#000", color: "#fff", padding: "4rem 0" } },
          h("h1", { className: "display-h home-masthead__title", style: { fontSize: "3rem", textTransform: "uppercase" } },
            (section.title_line_1 || "Mostafa") + (section.title_line_2 ? "\n" + section.title_line_2 : "")
          ),
          section.subtitle ? h("div", { className: "h-x-small home-masthead__tagline" }, section.subtitle) : null
        );
      case "headline":
        return h("section", { className: "section" },
          h("div", { className: "h-x-large" }, section.text || "")
        );
      case "rich_text":
        return h("section", { className: "section" }, rich(section.body));
      case "two_column":
        return h("section", { className: "section" },
          section.heading ? h("h2", { className: "h-medium" }, section.heading) : null,
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" } },
            rich(section.left),
            rich(section.right)
          )
        );
      case "hero_video":
        return h("section", { className: "section" },
          h("div", { className: "video-aspect-box" }, "Video: " + (section.video_url || "")),
          h("h1", { className: "display-h", style: { fontSize: "2rem" } }, section.title || "")
        );
      case "hero_image": {
        var heroSrc = getAsset(getAssetFn, section.image);
        return h("section", { className: "section" },
          heroSrc ? h("img", { className: "cms-preview__img", src: heroSrc, alt: section.alt || "" }) : null,
          h("h1", { className: "display-h", style: { fontSize: "2rem" } }, section.title || ""),
          section.subtitle ? h("p", null, section.subtitle) : null
        );
      }
      case "image_text": {
        var splitSrc = getAsset(getAssetFn, section.image);
        return h("section", { className: "section image-text" },
          rich(section.body),
          splitSrc ? h("img", { className: "cms-preview__img", src: splitSrc, alt: section.alt || "" }) : null
        );
      }
      case "video":
        return h("section", { className: "full-media-section" },
          h("div", { className: "video-aspect-box" }, "Video: " + (section.video_url || "")),
          section.caption ? h("div", { className: "caption-div" }, section.caption) : null
        );
      case "image": {
        var src = getAsset(getAssetFn, section.image);
        return h("section", { className: "page-media" },
          src ? h("img", { className: "cms-preview__img", src: src, alt: section.alt || "" }) : null,
          section.caption ? h("div", { className: "caption-div" }, section.caption) : null
        );
      }
      case "image_gallery": {
        var images = section.images || [];
        return h("section", { className: "section" },
          h("div", { className: "image-gallery" },
            images.map(function (item, i) {
              var imgSrc = getAsset(getAssetFn, item.image);
              return h("figure", { key: i },
                imgSrc ? h("img", { className: "cms-preview__img", src: imgSrc, alt: item.alt || "" }) : null,
                item.caption ? h("figcaption", null, item.caption) : null
              );
            })
          )
        );
      }
      case "stat":
        return h("section", { className: "section" },
          h("div", { className: "h-x-small" }, section.label || ""),
          h("div", { className: "display-h", style: { fontSize: "2.5rem" } }, section.value || "")
        );
      default:
        return h("section", { className: "section" },
          h("pre", null, JSON.stringify(section, null, 2))
        );
    }
  }

  function renderSections(data, getAssetFn) {
    if (data.body_mode === "legacy") {
      return h("div", { dangerouslySetInnerHTML: { __html: data.main_html || "<p class='cms-preview__empty'>No legacy HTML yet.</p>" } });
    }
    var sections = data.sections || [];
    if (!sections.length) {
      if (data.page_heading || data.page_content || data.page_image) return null;
      return h("div", { className: "cms-preview__empty" }, "Add sections to see a live-style preview.");
    }
    return h("div", null, sections.map(function (section, i) {
      return h("div", { key: i }, renderSection(section, getAssetFn));
    }));
  }

  var PagePreview = createClass({
    render: function () {
      var data = withVisualPage(getData(this.props.entry));
      return h("div", { className: "cms-preview" },
        h("div", { className: "cms-preview__meta" },
          h("span", null, data.title || "Untitled page"),
          data.permalink ? h("span", null, data.permalink) : null,
          data.show_projects_grid ? h("span", null, "Projects grid: on") : null,
          data.show_publications_list ? h("span", null, "Publications grid: on") : null,
          data.show_teaching_grid ? h("span", null, "Teaching grid: on") : null
        ),
        renderPageBasics(data, this.props.getAsset),
        renderSections(data, this.props.getAsset),
        data.show_projects_grid
          ? h("div", { className: "cms-preview__empty", style: { marginTop: "1.5rem" } },
              "Projects grid will render here on the live site from all entries in Projects."
            )
          : null,
        data.show_publications_list
          ? h("div", { className: "cms-preview__empty", style: { marginTop: "1.5rem" } },
              "Publications grid will render here on the live site from all entries in Publications."
            )
          : null,
        data.show_teaching_grid
          ? h("div", { className: "cms-preview__empty", style: { marginTop: "1.5rem" } },
              "Teaching grid will render here on the live site from all Teaching entries."
            )
          : null
      );
    },
  });

  var ProjectPreview = createClass({
    render: function () {
      var data = withVisualPage(getData(this.props.entry));
      var cover = getAsset(this.props.getAsset, data.cover_image);
      return h("div", { className: "cms-preview" },
        h("div", { className: "cms-preview__meta" },
          h("span", null, "Card preview (Projects grid)"),
          data.year ? h("span", null, data.year) : null,
          data.category ? h("span", null, data.category) : null
        ),
        h("div", { className: "projects-grid", style: { gridTemplateColumns: "minmax(0, 320px)" } },
          h("article", { className: "project-card" },
            h("div", { className: "project-card__media" },
              cover
                ? h("img", { className: "project-card__img", src: cover, alt: data.card_title || data.title || "" })
                : h("div", { className: "project-card__placeholder" }),
              (data.card_title || data.category)
                ? h("div", { className: "project-card__overlay" },
                    h("span", null, "| " + (data.card_title || data.title || "") + " |"),
                    h("span", null, data.category || "Research")
                  )
                : null
            ),
            data.year ? h("div", { className: "project-card__year" }, data.year) : null,
            h("h3", { className: "project-card__title" }, data.card_title || data.title || "Untitled project"),
            data.instructors ? h("p", { className: "project-card__instructors" },
              h("strong", null, "Instructors: "), data.instructors
            ) : null,
            data.summary ? h("p", { className: "project-card__summary" }, data.summary) : null
          )
        ),
        h("hr", { style: { margin: "2rem 0", border: 0, borderTop: "1px solid #ddd" } }),
        h("div", { className: "cms-preview__meta" }, h("span", null, "Detail page")),
        renderSections(data, this.props.getAsset)
      );
    },
  });

  var PublicationPreview = createClass({
    render: function () {
      var data = withVisualPage(getData(this.props.entry));
      var img = getAsset(this.props.getAsset, data.image);
      var links = [];
      if (data.pdf_url) links.push(h("a", { href: data.pdf_url, target: "_blank", rel: "noopener" }, "PDF"));
      if (data.bibtex_url) links.push(h("a", { href: data.bibtex_url, target: "_blank", rel: "noopener" }, "BibTeX"));
      if (data.article_url) links.push(h("a", { href: data.article_url, target: "_blank", rel: "noopener" }, "Article"));
      return h("div", { className: "cms-preview" },
        h("div", { className: "cms-preview__meta" },
          h("span", null, "Publication grid card preview"),
          data.year ? h("span", null, data.year) : null
        ),
        h("div", { className: "publications-grid", style: { gridTemplateColumns: "minmax(0, 320px)" } },
          h("article", { className: "publication-card" },
          h("div", { className: "publication-card__media" },
            img
              ? h("img", { className: "publication-card__img", src: img, alt: data.title || "" })
              : h("div", { className: "publication-card__placeholder" })
          ),
          h("div", { className: "publication-card__body" },
            h("h3", { className: "publication-card__title" }, data.title || "Untitled"),
            data.authors ? h("p", { className: "publication-card__authors" }, data.authors) : null,
            data.venue ? h("p", { className: "publication-card__venue" }, data.venue) : null,
            h("div", { className: "publication-card__links" }, links)
          )
          )
        )
      );
    },
  });

  var SettingsPreview = createClass({
    render: function () {
      var data = getData(this.props.entry);
      var nav = data.navigation || [];
      return h("div", { className: "cms-preview" },
        h("h1", null, data.site_name || "Site"),
        data.tagline ? h("p", null, data.tagline) : null,
        h("h2", { style: { fontSize: "1.1rem", marginTop: "1.5rem" } }, "Navigation"),
        h("ul", null, nav.map(function (item, i) {
          return h("li", { key: i }, (item.label || "") + " → " + (item.url || ""));
        })),
        data.copyright ? h("p", { style: { marginTop: "1.5rem", opacity: 0.7 } }, data.copyright) : null
      );
    },
  });

  CMS.registerPreviewStyle("preview.css");
  CMS.registerPreviewStyle("/css/design.css");
  CMS.registerPreviewTemplate("pages", PagePreview);
  CMS.registerPreviewTemplate("projects", ProjectPreview);
  CMS.registerPreviewTemplate("publications", PublicationPreview);
  CMS.registerPreviewTemplate("teaching", ProjectPreview);
  CMS.registerPreviewTemplate("site", SettingsPreview);
})();
