import Peer, { type DataConnection } from 'peerjs';
import type { CharacterRole, EmoteType, PeerPayload, PeerStatus } from '../types/museum';

const ROOM_PREFIX = 'ourmuseum-afiq-';

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export interface PeerSyncCallbacks {
  onStatusChange: (status: PeerStatus, message?: string) => void;
  onRemoteState: (state: {
    role: CharacterRole;
    x: number;
    z: number;
    yaw: number;
    isMoving: boolean;
    emote: EmoteType;
  }) => void;
  onRemoteNote: (role: CharacterRole, text: string) => void;
  onRemoteEmote: (role: CharacterRole, emote: EmoteType, walkTogether?: boolean) => void;
  onRemoteProposalYes: () => void;
}

export class CouplePeerManager {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private callbacks: PeerSyncCallbacks;
  private roomCode = '';
  private lastSentAt = 0;

  constructor(callbacks: PeerSyncCallbacks) {
    this.callbacks = callbacks;
  }

  getRoomCode(): string {
    return this.roomCode;
  }

  isConnected(): boolean {
    return Boolean(this.conn && this.conn.open);
  }

  hostRoom(code: string): void {
    this.disconnect();
    this.roomCode = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const peerId = `${ROOM_PREFIX}${this.roomCode}`;
    this.callbacks.onStatusChange('creating', 'Creating live room…');

    const peer = new Peer(peerId, { debug: 0 });
    this.peer = peer;

    peer.on('open', () => {
      this.callbacks.onStatusChange('waiting', `Room ${this.roomCode} ready — waiting for partner`);
    });

    peer.on('connection', (connection) => {
      this.attachConnection(connection);
    });

    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        // Room already exists — join as guest instead!
        this.joinRoom(this.roomCode);
      } else {
        this.callbacks.onStatusChange('error', 'Live link unavailable — Solo Companion active');
      }
    });
  }

  joinRoom(code: string): void {
    this.disconnect();
    this.roomCode = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const targetPeerId = `${ROOM_PREFIX}${this.roomCode}`;
    this.callbacks.onStatusChange('connecting', `Joining room ${this.roomCode}…`);

    const peer = new Peer({ debug: 0 });
    this.peer = peer;

    peer.on('open', () => {
      const connection = peer.connect(targetPeerId, { reliable: false });
      this.attachConnection(connection);
    });

    peer.on('error', () => {
      this.callbacks.onStatusChange('error', 'Could not reach room — Solo Companion active');
    });
  }

  private attachConnection(connection: DataConnection): void {
    if (this.conn && this.conn !== connection) {
      this.conn.close();
    }
    this.conn = connection;

    connection.on('open', () => {
      this.callbacks.onStatusChange('connected', `Connected in room ${this.roomCode}`);
    });

    connection.on('data', (raw) => {
      const msg = raw as PeerPayload;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'state') {
        this.callbacks.onRemoteState(msg);
      } else if (msg.type === 'note') {
        this.callbacks.onRemoteNote(msg.role, msg.text);
      } else if (msg.type === 'emote') {
        this.callbacks.onRemoteEmote(msg.role, msg.emote, msg.walkTogether);
      } else if (msg.type === 'proposal_yes') {
        this.callbacks.onRemoteProposalYes();
      }
    });

    connection.on('close', () => {
      this.conn = null;
      this.callbacks.onStatusChange('waiting', 'Partner disconnected — Solo Companion active');
    });

    connection.on('error', () => {
      this.callbacks.onStatusChange('error', 'Connection interrupted');
    });
  }

  sendState(
    role: CharacterRole,
    x: number,
    z: number,
    yaw: number,
    isMoving: boolean,
    emote: EmoteType,
  ): void {
    if (!this.conn || !this.conn.open) return;
    const now = performance.now();
    if (now - this.lastSentAt < 55) return; // ~18 Hz throttle
    this.lastSentAt = now;
    const payload: PeerPayload = { type: 'state', role, x, z, yaw, isMoving, emote };
    this.conn.send(payload);
  }

  sendNote(role: CharacterRole, text: string): void {
    if (!this.conn || !this.conn.open) return;
    const payload: PeerPayload = { type: 'note', role, text };
    this.conn.send(payload);
  }

  sendEmote(role: CharacterRole, emote: EmoteType, walkTogether?: boolean): void {
    if (!this.conn || !this.conn.open) return;
    const payload: PeerPayload = { type: 'emote', role, emote, walkTogether };
    this.conn.send(payload);
  }

  sendProposalYes(): void {
    if (!this.conn || !this.conn.open) return;
    const payload: PeerPayload = { type: 'proposal_yes' };
    this.conn.send(payload);
  }

  disconnect(): void {
    if (this.conn) {
      this.conn.close();
      this.conn = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
    this.callbacks.onStatusChange('solo');
  }
}
