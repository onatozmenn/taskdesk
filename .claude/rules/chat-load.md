---
paths:
  - "web/chatload.ts"
  - "web/chatload.test.ts"
  - "ios/Taskdesk/ChatCache.swift"
  - "android/app/src/main/java/dev/taskdesk/mobile/ChatCache.kt"
  - "web/css/chat-load-failed.css"
---

Loading a task's chat must never end in endless placeholders (#1322).

Web (`App.tsx` `loadEvents`, at most two loads at a time): `api.events` ends after `EVENTS_TIMEOUT_MS` (20 s), so a load that hangs on a dead connection cannot block the queue. A failed load is tried again up to 5 times (2, 4, 8, 16, 32 s), a first load too. A chat that has no events yet then shows the error with Try again (`Chat` `loadError`, `web/css/chat-load-failed.css`) instead of the skeleton, and the error goes to the client error log (`reportError`, `chatLoadError`). After a reconnect, `reloadOnReconnect` loads the loaded chats, the open one and the failed ones again (a chat that never loaded is not among the loaded ones). Tests `web/chatload.test.ts`.

iPhone (`TaskDetailView`): the chat polls every 2.5 s (`startPoll`, never more than one timer). When the app comes back to the front (`scenePhase` `.active`) and after a network change (`MeshNet.changed`), the poll starts again and the chat loads at once. A failed first load with nothing from `ChatCache` shows `ChatLoadFailed` (reason and Try again) in place of `ChatSkeleton`; the poll keeps trying. A failed load goes into the bug report's `ErrorLog` once per failure (`ChatLoad.logLine`, tested in `BugReportTests`). The poll sends the chat's ETag (`API.events(_:etag:)`); the events route (web `routes/tasks.ts` and the phone listener `mobile.ts`) answers through `jsonCached`, so an unchanged chat is a 304 without a body and nothing is decoded or built again. Smoothness rules (the chat lagged while scrolling and polling): `EventView` and `FoldedCard` are `.equatable()` in the chat (closures count only as there or not), `Markdown.parse`/`inline` are cached by text (NSCache), the card's place in the chat is kept as a yes/no (`cardInSight`), never as a position that changes every scroll frame, the reply box's text is a `DraftBox` observed only by the reply box (`DraftObserving`), so typing does not build the chat again, and state is written only when it really changes (also in `Store.refresh`: `listAt` is not @Published).

Android (`Store`, `ChatScreen`, `ChatCache.kt`; #1417): an uncached chat shows `ChatSkeleton` until its first load finishes. If the first load fails with nothing from `ChatCache`, `ChatScreen` shows `ChatLoadFailed` (reason and Try again, `store.reloadChat()`) instead of placeholders; the poll and `MeshNode.changed` keep trying and replace it once the chat loads. Failed chat loads go into the bug report's `ErrorLog` once per failure (`ChatLoad.logLine`, tested in `BugReportTest`).
