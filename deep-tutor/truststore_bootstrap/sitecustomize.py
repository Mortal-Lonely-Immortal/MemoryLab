"""Use the Windows certificate store for HTTPS.

Corporate TLS-inspection proxies and some antivirus products install a local
root CA in the Windows store but not in Python's certifi bundle.  DeepTutor's
embedding calls then fail with CERTIFICATE_VERIFY_FAILED even though Edge,
PowerShell and curl succeed.  truststore delegates verification to the OS
store so those certificates are trusted without disabling verification.
"""
try:
    import truststore
    truststore.inject_into_ssl()
except Exception as exc:  # keep startup working on a bare Python
    try:
        import sys
        sys.stderr.write("truststore bootstrap skipped: %s\n" % exc)
    except Exception:
        pass

# SQLite 3.50.4 (the build shipped in DeepTutor's bundled Python) raises
# "unable to open database file" when a query has to spill a temp b-tree and
# the session contains a large metadata row (for example a saved SVG
# visualization).  Keep temp b-trees in memory for DeepTutor's small local
# databases.  This hook applies to every SQLite connection opened by the
# backend, not only the one patched in sqlite_store.py, and survives a venv
# package update.
try:
    import sqlite3

    _memorylab_sqlite_connect = sqlite3.connect

    def _memorylab_connect_with_memory_temp(*args, **kwargs):
        conn = _memorylab_sqlite_connect(*args, **kwargs)
        try:
            conn.execute("PRAGMA temp_store = MEMORY")
        except Exception:
            pass
        return conn

    sqlite3.connect = _memorylab_connect_with_memory_temp
except Exception:
    pass
