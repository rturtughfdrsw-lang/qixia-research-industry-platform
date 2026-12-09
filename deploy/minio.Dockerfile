FROM golang:1.25-bookworm AS build
ARG MINIO_VERSION=v0.0.0-20251015172955-9e49d5e7a648
RUN go mod download github.com/minio/minio@${MINIO_VERSION} \
    && cd "$(go env GOMODCACHE)/github.com/minio/minio@${MINIO_VERSION}" \
    && cp LICENSE /minio-LICENSE \
    && CGO_ENABLED=0 go build -trimpath -o /minio .

FROM alpine:3.22
RUN apk add --no-cache ca-certificates \
    && addgroup -S storage && adduser -S -G storage storage \
    && mkdir /data && chown storage:storage /data
COPY --from=build /minio /usr/local/bin/minio
COPY --from=build /minio-LICENSE /usr/share/licenses/minio/LICENSE
USER storage
EXPOSE 9000 9001
ENTRYPOINT ["minio"]
CMD ["server","/data","--console-address",":9001"]
