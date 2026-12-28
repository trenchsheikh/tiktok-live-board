import { TikTokLiveConnection, WebcastEvent, ControlEvent } from "tiktok-live-connector";
import { sanitizeUsername } from "./config.js";

function extractUser(data) {
  return (
    data?.user?.uniqueId ||
    data?.uniqueId ||
    data?.user?.nickname ||
    data?.nickname ||
    "viewer"
  );
}

export class TikTokBridge {
  constructor({ onEvent, onStatus, connectionFactory } = {}) {
    this.onEvent = onEvent || (() => {});
    this.onStatus = onStatus || (() => {});
    this.connectionFactory =
      connectionFactory || ((username) => new TikTokLiveConnection(username));
    this.connection = null;
    this.status = {
      state: "disconnected",
      username: "",
      roomId: null,
      error: null,
    };
  }

  getStatus() {
    return { ...this.status };
  }

  setStatus(patch) {
    this.status = { ...this.status, ...patch };
    this.onStatus(this.getStatus());
  }

  async connect(rawUsername) {
    const username = sanitizeUsername(rawUsername);
    if (!username) {
      throw new Error("Enter a valid TikTok username (without spaces).");
    }

    await this.disconnect();

    this.setStatus({
      state: "connecting",
      username,
      roomId: null,
      error: null,
    });

    const conn = this.connectionFactory(username);
    this.connection = conn;

    conn.on(WebcastEvent.FOLLOW, (data) => {
      this.onEvent({ type: "follow", user: extractUser(data) });
    });

    conn.on(WebcastEvent.LIKE, (data) => {
      this.onEvent({
        type: "like",
        user: extractUser(data),
        likeCount: Number(data?.likeCount) || 1,
        totalLikeCount: Number(data?.totalLikeCount) || undefined,
      });
    });

    conn.on(WebcastEvent.GIFT, (data) => {
      const giftDetails = data?.giftDetails || data?.extendedGiftInfo || {};
      this.onEvent({
        type: "gift",
        user: extractUser(data),
        giftName:
          data?.giftName ||
          giftDetails?.giftName ||
          giftDetails?.name ||
          `Gift ${data?.giftId || ""}`.trim(),
        giftId: data?.giftId,
        groupId: data?.groupId,
        giftType: data?.giftType ?? giftDetails?.giftType ?? 0,
        repeatCount: Number(data?.repeatCount) || 1,
        repeatEnd: data?.repeatEnd,
        diamondCount:
          Number(data?.diamondCount) ||
          Number(giftDetails?.diamondCount) ||
          Number(giftDetails?.diamond_count) ||
          1,
      });
    });

    conn.on(WebcastEvent.CHAT, (data) => {
      this.onEvent({
        type: "chat",
        user: extractUser(data),
        comment: String(data?.comment || ""),
      });
    });

    conn.on(WebcastEvent.SHARE, (data) => {
      this.onEvent({ type: "share", user: extractUser(data) });
    });

    conn.on(WebcastEvent.ROOM_USER, (data) => {
      const count =
        Number(data?.viewerCount ?? data?.total ?? data?.totalUser ?? data?.mTotal) || 0;
      this.onEvent({
        type: "roomUser",
        viewerCount: count,
      });
    });

    conn.on(WebcastEvent.STREAM_END, () => {
      if (this.connection === conn) {
        this.connection = null;
        this.setStatus({
          state: "disconnected",
          roomId: null,
          error: "Stream ended",
        });
      }
    });

    conn.on(ControlEvent.DISCONNECTED, () => {
      if (this.connection === conn) {
        this.connection = null;
        this.setStatus({
          state: "disconnected",
          roomId: null,
        });
      }
    });

    conn.on(ControlEvent.ERROR, (err) => {
      if (this.connection === conn) {
        this.setStatus({
          state: "error",
          error: err?.message || "Connection error",
        });
      }
    });

    try {
      const state = await conn.connect();
      if (this.connection !== conn) return this.getStatus();
      const initialViewers = Number(state?.roomInfo?.user_count ?? state?.viewerCount) || 0;
      if (initialViewers > 0) {
        this.onEvent({ type: "roomUser", viewerCount: initialViewers });
      }
      this.setStatus({
        state: "connected",
        username,
        roomId: state?.roomId || null,
        error: null,
      });
      return this.getStatus();
    } catch (err) {
      if (this.connection === conn) {
        this.connection = null;
      }
      const message = err?.message || "Could not connect. Is this user currently Live?";
      this.setStatus({
        state: "error",
        username,
        roomId: null,
        error: message,
      });
      throw new Error(message);
    }
  }

  async disconnect() {
    const conn = this.connection;
    this.connection = null;
    if (conn) {
      try {
        if (typeof conn.disconnect === "function") {
          await conn.disconnect();
        }
      } catch {
        // Ignore disconnect errors on stale sockets
      }
    }
    this.setStatus({
      state: "disconnected",
      roomId: null,
      error: null,
    });
    return this.getStatus();
  }
}
