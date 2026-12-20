"""External requests disabled unless the owner explicitly opts in."""
import os
from urllib.request import build_opener, ProxyHandler, HTTPRedirectHandler

def external_enabled():
    return os.environ.get("FROST_ALLOW_EXTERNAL_APIS") == "1"

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def external_open(url, timeout):
    if not external_enabled():
        raise PermissionError("External APIs disabled. Owner permission required.")
    return build_opener(ProxyHandler({}), NoRedirect()).open(url, timeout=timeout)
