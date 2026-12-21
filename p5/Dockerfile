FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

# The whole p5 runtime is static. Keep this list in sync when adding
# new top-level files to p5/ (the opening film lives in intro-film.*).
COPY index.html /usr/share/nginx/html/index.html
COPY teach.js /usr/share/nginx/html/teach.js
COPY teach.css /usr/share/nginx/html/teach.css
COPY deeptutor.js /usr/share/nginx/html/deeptutor.js
COPY deeptutor.css /usr/share/nginx/html/deeptutor.css
COPY deeptutor_selection.css /usr/share/nginx/html/deeptutor_selection.css
COPY tutor-image-viewer.js /usr/share/nginx/html/tutor-image-viewer.js
COPY ui-refresh.css /usr/share/nginx/html/ui-refresh.css
COPY intro-film.js /usr/share/nginx/html/intro-film.js
COPY intro-film.css /usr/share/nginx/html/intro-film.css
COPY music-player.js /usr/share/nginx/html/music-player.js
COPY music-player.css /usr/share/nginx/html/music-player.css
COPY archive3d.bundle.js /usr/share/nginx/html/archive3d.bundle.js
COPY archive3d.css /usr/share/nginx/html/archive3d.css
COPY mermaid.min.js /usr/share/nginx/html/mermaid.min.js
COPY mermaid.LICENSE /usr/share/nginx/html/mermaid.LICENSE
COPY vendor /usr/share/nginx/html/vendor
COPY assets /usr/share/nginx/html/assets

EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/
