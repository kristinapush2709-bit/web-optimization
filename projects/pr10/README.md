# ПР 10 — Apache Web Server

Учебное выполнение тем курса [LabEx Apache Web Server](https://labex.io/courses/apache-web-server) на локальном Apache. Вариант 22.

## Запуск

Распакуйте `apache-project.zip`. На Debian/Ubuntu с Python 3 и Apache 2:

```bash
sudo apt update
sudo apt install apache2 python3
python3 test_apache.py
```

Скрипт запускает отдельный Apache на 127.0.0.1:18081, проверяет 10 HTTP-запросов и завершает процесс, не изменяя системную конфигурацию. Проверяются DocumentRoot, UserDir, два виртуальных хоста, .htaccess, редиректы 301/302 и внутреннее преобразование URL. GitHub Pages не запускает Apache.
