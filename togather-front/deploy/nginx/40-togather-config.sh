#!/bin/sh
set -eu

case "${SITE_DOMAIN:-}" in
    ''|*[!a-zA-Z0-9.-]*|.*|*.)
        echo 'SITE_DOMAIN must be a hostname without a scheme, port, or path' >&2
        exit 1 ;;
esac

case "${TLS_ENABLED:-false}" in
    true)
        for certificate_file in fullchain.pem privkey.pem; do
            if [ ! -s "/etc/letsencrypt/live/$SITE_DOMAIN/$certificate_file" ]; then
                echo 'TLS is enabled but the certificate/key is missing; refusing HTTP fallback' >&2
                exit 1
            fi
        done
        configuration_template=https.conf.template ;;
    false) configuration_template=http.conf.template ;;
    *) echo 'TLS_ENABLED must be true or false' >&2; exit 1 ;;
esac

# Substitute the hostname only; retain Nginx variables such as $request_uri.
envsubst '${SITE_DOMAIN}' \
    < "/opt/togather/nginx/$configuration_template" \
    > /etc/nginx/conf.d/default.conf
nginx -t
