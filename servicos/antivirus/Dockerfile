FROM clamav/clamav:1.4.6@sha256:336558e74278168c8e87061eeb1116fae64723f2d1644fda7382311912405b4e
RUN apk add --no-cache python3 && chown -R clamav:clamav /var/lib/clamav && \
    (test -s /var/lib/clamav/main.cvd || test -s /var/lib/clamav/main.cld) && \
    (test -s /var/lib/clamav/daily.cvd || test -s /var/lib/clamav/daily.cld)
ENV TZ=UTC LC_ALL=C PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /opt/guimaraes-antivirus
COPY servidor.py clamd.conf freshclam.conf NOTICE.txt LICENSE-ClamAV.txt ./
USER clamav
ENTRYPOINT ["python3", "-S", "/opt/guimaraes-antivirus/servidor.py"]
