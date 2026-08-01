import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { RedisService } from '../redis/redis.service';

export interface RoomUser {
  id: string;
  name: string;
  isHost: boolean;
}

interface CollabRoom {
  code: string;
  language: string;
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    credentials: true,
  },
})
export class InterviewsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private readonly redisService: RedisService) {}

  private roomUsersKey(roomId: string) {
    return `active_rooms:${roomId}:users`;
  }

  private collabStateKey(roomId: string) {
    return `temporary_code_state:${roomId}`;
  }

  private socketRoomsKey(socketId: string) {
    return `websocket_sessions:${socketId}:rooms`;
  }

  private async readRoomUsers(roomId: string): Promise<RoomUser[]> {
    const redis = this.redisService.getClient();
    const usersRaw = await redis.hgetall(this.roomUsersKey(roomId));
    return Object.values(usersRaw as Record<string, string>).map(
      (userJson) => JSON.parse(userJson) as RoomUser,
    );
  }

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @MessageBody() data: any,
    @ConnectedSocket() client: Socket,
  ) {
    const redis = this.redisService.getClient();
    let payload = typeof data === 'string' ? JSON.parse(data) : data;
    const roomId: string = payload?.roomId?.replace(/['"]+/g, '').trim();
    const name: string = payload?.name || 'Anonymous';

    if (!roomId) return;

    client.join(roomId);

    const roomUsers = await this.readRoomUsers(roomId);
    const isHost = roomUsers.length === 0;
    const user: RoomUser = { id: client.id, name, isHost };
    await redis.hset(this.roomUsersKey(roomId), client.id, JSON.stringify(user));
    await redis.sadd(this.socketRoomsKey(client.id), roomId);

    const updatedUsers = await this.readRoomUsers(roomId);
    this.server.to(roomId).emit('roomStats', {
      roomId,
      users: updatedUsers,
    });

    client.to(roomId).emit('user-joined', client.id);

    const existingUserIds = updatedUsers.map((roomUser) => roomUser.id).filter(id => id !== client.id);
    if (existingUserIds.length > 0) {
      client.emit('existing-users', existingUserIds);
    }
  }

  // ── Collaborative coding ────────────────────────────────────────────────────

  @SubscribeMessage('collab-join')
  async handleCollabJoin(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const redis = this.redisService.getClient();
    const roomId = data.roomId;
    client.join(`collab:${roomId}`);
    await redis.sadd(this.socketRoomsKey(client.id), `collab:${roomId}`);

    // Send current state to the newcomer
    const stateRaw = await redis.get(this.collabStateKey(roomId));
    const state = stateRaw ? (JSON.parse(stateRaw) as CollabRoom) : null;
    if (state) {
      client.emit('collab-init', state);
    }
  }

  @SubscribeMessage('code-change')
  async handleCodeChange(
    @MessageBody() data: { roomId: string; code: string; language: string },
    @ConnectedSocket() client: Socket,
  ) {
    const redis = this.redisService.getClient();
    // Update server state
    await redis.set(
      this.collabStateKey(data.roomId),
      JSON.stringify({ code: data.code, language: data.language }),
      'EX',
      60 * 60 * 24,
    );
    // Broadcast to everyone else in the collab room
    client.to(`collab:${data.roomId}`).emit('code-change', {
      code: data.code,
      language: data.language,
      from: client.id,
    });
  }

  @SubscribeMessage('cursor-move')
  handleCursorMove(
    @MessageBody() data: { roomId: string; position: { lineNumber: number; column: number }; name: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.to(`collab:${data.roomId}`).emit('cursor-move', {
      socketId: client.id,
      name: data.name,
      position: data.position,
    });
  }

  @SubscribeMessage('language-change')
  async handleLanguageChange(
    @MessageBody() data: { roomId: string; language: string },
    @ConnectedSocket() client: Socket,
  ) {
    const redis = this.redisService.getClient();
    const stateRaw = await redis.get(this.collabStateKey(data.roomId));
    const state = stateRaw ? (JSON.parse(stateRaw) as CollabRoom) : null;
    if (state) {
      await redis.set(
        this.collabStateKey(data.roomId),
        JSON.stringify({ ...state, language: data.language }),
        'EX',
        60 * 60 * 24,
      );
    }
    client.to(`collab:${data.roomId}`).emit('language-change', { language: data.language });
  }

  // ── WebRTC signaling ────────────────────────────────────────────────────────

  async handleDisconnect(client: Socket) {
    const redis = this.redisService.getClient();
    const roomIds = await redis.smembers(this.socketRoomsKey(client.id));

    for (const room of roomIds) {
      if (room.startsWith('collab:')) {
        continue;
      }

      await redis.hdel(this.roomUsersKey(room), client.id);
      const users = await this.readRoomUsers(room);
      this.server.to(room).emit('user-left', client.id);
      this.server.to(room).emit('roomStats', { roomId: room, users });

      if (users.length === 0) {
        await redis.del(this.roomUsersKey(room));
      }
    }

    await redis.del(this.socketRoomsKey(client.id));

    // Broadcast cursor removal to all collab rooms this client was in
    this.server.emit('cursor-leave', { socketId: client.id });
  }

  @SubscribeMessage('webrtc-signal')
  handleWebrtcSignal(@MessageBody() data: { target: string; signal: any }, @ConnectedSocket() client: Socket) {
    client.to(data.target).emit('webrtc-signal', { caller: client.id, signal: data.signal });
  }
}