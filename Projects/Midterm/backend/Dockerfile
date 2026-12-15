FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 DJANGO_DEBUG=0 PORT=8001
WORKDIR /app
COPY requirements.lock.txt .
RUN python -m pip install --no-cache-dir -r requirements.lock.txt
COPY --chown=10001:10001 arena/ arena/
COPY --chown=10001:10001 config/ config/
COPY --chown=10001:10001 manage.py start.sh ./
USER 10001:10001
EXPOSE 8001
CMD ["bash", "start.sh"]
