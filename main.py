"""
FortifyPay Service Runner.
Launches all 4 microservices (Auth, Wallet, Transaction, IDS) 
and the Celery background worker concurrently from a single script.
"""

import os
import sys
import subprocess
import time

# List of services with their app module names and ports
SERVICES = [
    ("Auth Service", "services.auth.main:app", "8001"),
    ("Wallet Service", "services.wallet.main:app", "8002"),
    ("Transaction Service", "services.transaction.main:app", "8003"),
    ("IDS Service", "services.ids.main:app", "8005"),
]

def main():
    # Make sure we are running in the workspace root
    cwd = os.path.dirname(os.path.abspath(__file__))
    os.chdir(cwd)
    sys.path.insert(0, cwd)

    # Detect if .venv python executable exists to bypass Anaconda/global python conflicts
    venv_python = os.path.join(cwd, ".venv", "Scripts", "python.exe")
    python_exe = venv_python if os.path.exists(venv_python) else sys.executable

    processes = []

    # Configure default local environment variables for spawned processes
    env = os.environ.copy()
    env.update({
        "POSTGRES_USER": "fortifypay_admin",
        "POSTGRES_PASSWORD": "secure_postgres_db_password_change_me",
        "POSTGRES_DB": "fortifypay_db",
        "POSTGRES_HOST": "localhost",
        "POSTGRES_PORT": "5445",
        "REDIS_HOST": "localhost",
        "REDIS_PORT": "6379",
        "REDIS_PASSWORD": "secure_redis_password_change_me",
        "JWT_SECRET_KEY": "super_secure_unpredictable_cryptographic_secret_key_32_bytes",
        "JWT_ALGORITHM": "HS256",
        "ACCESS_TOKEN_EXPIRE_MINUTES": "15",
        "IDS_SERVICE_URL": "http://127.0.0.1:8005",
        "CELERY_BROKER_URL": "redis://:secure_redis_password_change_me@127.0.0.1:6379/1",
        "CELERY_RESULT_BACKEND": "redis://:secure_redis_password_change_me@127.0.0.1:6379/1"
    })

    print("=" * 60)
    print("      Starting FortifyPay Microservices Suite Locally        ")
    print("=" * 60)

    try:
        # 1. Start Celery worker in the background
        print("Launching Celery worker queue handler...")
        celery_proc = subprocess.Popen(
            [
                python_exe, "-m", "celery",
                "-A", "services.transaction.tasks.celery_app",
                "worker",
                "--loglevel=warning",
                "-P", "solo"
            ],
            cwd=cwd,
            env=env
        )
        processes.append(celery_proc)
        time.sleep(0.5)

        # 2. Start Uvicorn servers for each service
        for name, app_module, port in SERVICES:
            print(f"Launching {name} on port {port}...")
            proc = subprocess.Popen(
                [
                    python_exe, "-m", "uvicorn",
                    app_module,
                    "--host", "127.0.0.1",
                    "--port", port,
                    "--log-level", "warning"
                ],
                cwd=cwd,
                env=env
            )
            processes.append(proc)
            time.sleep(0.5)

        print("-" * 60)
        print("All microservices and worker queues are running!")
        print("Press Ctrl+C to stop all services simultaneously.")
        print("-" * 60)

        # Keep main thread alive
        while True:
            time.sleep(1)

    except KeyboardInterrupt:
        print("\nShutting down all processes...")
        # Terminate all spawned processes
        for proc in processes:
            try:
                proc.terminate()
            except Exception:
                pass

        # Wait for all processes to terminate cleanly
        for proc in processes:
            try:
                proc.wait(timeout=3)
            except Exception:
                # Force kill if they don't terminate swiftly
                try:
                    proc.kill()
                except Exception:
                    pass

        print("Shutdown complete. All services stopped.")

if __name__ == "__main__":
    main()
