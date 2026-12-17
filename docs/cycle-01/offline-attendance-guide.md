# Offline attendance guide

Offline attendance is designed for one designated staff device per session. It is not multi-device replication and cannot provide a globally live missing-participant list while disconnected.

1. Sign in while online as the assigned staff member.
2. Open Staff → Sync and select **Download for offline use** for the assigned session.
3. Confirm the roster count and last downloaded time.
4. At the venue, use Attendance or Missing. Present, excused, manual, and QR actions are saved to IndexedDB before confirmation is shown.
5. Refresh or restart the browser if needed; downloaded roster and pending events remain on that device.
6. When connectivity returns, open Sync and choose **Sync now**.
7. Review failed or conflicted records. Do not close/finalize attendance until pending events are synchronized.

Cached data is limited to the explicitly downloaded session roster and attendance queue. Remove old browser site data after the session or use the browser's site-data controls. Lost device storage can make unsynchronized events unrecoverable; retain the physical signature sheet as operational backup.
