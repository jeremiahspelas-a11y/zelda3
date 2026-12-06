"""Exercise an exported instrumented project on loopback in touch-enabled Chromium."""
import functools
import http.server
import os
import sys
import threading
from playwright.sync_api import sync_playwright

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=sys.argv[1])
with http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as driver:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 800, "height": 360}, has_touch=True, is_mobile=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    with page.expect_console_message(predicate=lambda msg: "GODOT_PROBE_READY" in msg.text, timeout=60000):
        page.goto(f"http://127.0.0.1:{server.server_port}/")
    with page.expect_console_message(predicate=lambda msg: "GODOT_PROBE_TOUCH" in msg.text):
        page.locator("canvas").tap()
    assert not errors, errors
    print("Godot Web startup and touchscreen event passed")
    browser.close()
