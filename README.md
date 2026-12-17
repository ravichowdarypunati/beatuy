# Glow Beauty Studio - Appointment Booking System
*Your Beauty, Our Passion.*

Django + Bootstrap 5 + Matter.js (falling products) + Three.js (3D crystal). SQLite now, MySQL-ready.

## What happens (the flow)
1. Customer opens the homepage; beauty products fall from the top and react to touch.
2. Picks a service card, taps **Book Now** (service is pre-selected on the form).
3. Chooses a date; free time slots load live from the Django backend.
4. Fills name, mobile, email; Django validates everything.
5. Slot is re-checked (and protected by a database constraint), booking saved in the SQL database.
6. Confirmation page shows the **Booking Reference ID** (e.g. GBS-7K3Q9A) and an email is sent.
7. Owner manages everything in the Admin dashboard.

---
## Setup in VS Code

### 1. Install Python and VS Code
- Python 3.10+ from https://www.python.org/downloads/ (Windows: tick **Add Python to PATH**).
- VS Code from https://code.visualstudio.com/ (install the "Python" extension).

### 2. Open the project folder
Unzip `beauty_parlour.zip`, then VS Code -> File -> Open Folder -> `beauty_parlour`. Open the terminal (Ctrl+`).

### 3. Create and activate a virtual environment
**Windows (PowerShell):**
```
python -m venv venv
venv\Scripts\activate
```
(If blocked: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first.)

**macOS / Linux:**
```
python3 -m venv venv
source venv/bin/activate
```

### 4. Install Django and packages
```
pip install -r requirements.txt
```

### 5. Create the database tables (migrations)
Windows: `python manage.py makemigrations bookings` then `python manage.py migrate`
macOS:   `python3 manage.py makemigrations bookings` then `python3 manage.py migrate`

### 6. Add the six starter services
```
python manage.py seed_services
```

### 7. Create the owner (admin) account
```
python manage.py createsuperuser
```

### 8. Run the server
```
python manage.py runserver
```
- Website: http://127.0.0.1:8000/
- Admin:   http://127.0.0.1:8000/admin/

(On macOS use `python3` if `python` is not found.)

### Test on your phone (to feel the touch physics)
Run `python manage.py runserver 0.0.0.0:8000`, find your computer's IP (Windows `ipconfig`, macOS `ipconfig getifaddr en0`), and open `http://YOUR-IP:8000` on a phone on the same Wi-Fi.
Note: iPhone tilt-gravity needs HTTPS in most cases; touch, drag, throw and vibration work on Android over HTTP.

---
## Add YOUR images
| What | Where |
|---|---|
| Service photos | Admin -> Services -> upload image (or overwrite files in `media/services/`) |
| About, gallery, booking photo | overwrite `static/images/about.jpg`, `gallery1..6.jpg`, `booking.jpg` |
| **Falling products** | put transparent PNGs in `static/images/products/` and list the names in `CUSTOM_IMAGES` at the top of `static/js/physics.js`, e.g. `['lipstick.png','perfume.png']` |

The included images are simple placeholders; replace them with real photos. Without product PNGs, drawn rose-gold lipstick, perfume, nail polish, compact, jar, brush and gems fall instead.

## Change salon details
`beauty_parlour/settings.py` -> `STUDIO_INFO` (address, phone, email, hours). Time slots: `TIME_SLOTS` in `bookings/models.py`.

## Emails
Confirmation emails print in the terminal by default. For real email, use the SMTP block in `settings.py` (Gmail needs an App Password).

## Switching to MySQL later
1. Create DB: `CREATE DATABASE glow_beauty_studio CHARACTER SET utf8mb4;`
2. `pip install mysqlclient`
3. In `settings.py` comment out the SQLite block and uncomment the MySQL block.
4. `python manage.py migrate`, `seed_services`, `createsuperuser` again.

## Admin features
Services: add/edit/delete, upload images, edit price and availability right in the list.
Appointments: search by name, mobile, reference or email; filter by date, service, status; change status inline or with bulk actions; see all contact details.
Customer pages: `/my-bookings/` (history by mobile number + cancellation), `/services/?q=` (search).

## Project layout
```
beauty_parlour/  manage.py, settings.py, urls.py, wsgi.py, asgi.py
bookings/        models.py views.py forms.py urls.py admin.py migrations/
templates/       base, home, services, booking, booking_success, contact, history
static/          css/style.css  js/(script, physics, gem3d, booking)  images/
media/services/  uploaded service images
```
