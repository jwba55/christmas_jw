FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src/ src/
RUN mvn --batch-mode --no-transfer-progress verify

FROM eclipse-temurin:21-jre-alpine
RUN apk add --no-cache bash nginx tini
WORKDIR /app
COPY --from=build /build/target/snow-post.jar /app/card.jar
COPY --from=build /build/target/classes/static/ /app/site/
COPY docker/nginx.conf /etc/nginx/nginx.conf
COPY docker/run.sh /app/run.sh
ARG REVISION=local
RUN printf '%s' "$REVISION" > /app/site/version.txt
USER nginx
RUN nginx -t
EXPOSE 8080
ENTRYPOINT ["/sbin/tini", "-g", "--", "/bin/bash", "/app/run.sh"]
