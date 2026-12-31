FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node index.html ./
COPY --chown=node:node jeu ./jeu
COPY --chown=node:node polices ./polices
COPY --chown=node:node serveur ./serveur
RUN mkdir /donnees && chown node:node /donnees
ENV NODE_ENV=production PORT=3000 DONNEES=/donnees
USER node
EXPOSE 3000
VOLUME /donnees
HEALTHCHECK --interval=60s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/sante || exit 1
CMD ["node", "serveur/server.js"]
