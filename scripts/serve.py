"""Serve the study site locally with Python's standard library."""
import argparse
import functools
import http.server
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description="CS2680 中文学习网站")
    parser.add_argument("--port", type=int, default=2680)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent.parent
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root))
    try:
        with http.server.ThreadingHTTPServer((args.host, args.port), handler) as server:
            print(f"CS2680 中文学习手册: http://{args.host}:{args.port}", flush=True)
            server.serve_forever()
    except OSError as error:
        parser.exit(1, f"无法启动服务：{error}。可以用 --port 2681 更换端口。\n")
    except KeyboardInterrupt:
        print("\n服务已停止。")


if __name__ == "__main__":
    main()
