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

export interface RoomUser {
  id: string;
  name: string;
  isHost: boolean;
}

@WebSocketGateway({
  cors: {
    origin: '*', // We will lock this to your Next.js URL later
  },
})
export class InterviewsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // In-memory map to track socket IDs inside rooms
  private activeRooms: Map<string, Map<string, RoomUser>> = new Map();

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }


  @SubscribeMessage('joinRoom')
    handleJoinRoom(
      @MessageBody() data: any, 
      @ConnectedSocket() client: Socket
    ) {
      let payload = typeof data === 'string' ? JSON.parse(data) : data;
      let roomId = payload?.roomId;
      let name = payload?.name || 'Anonymous'; 
      
      if (!roomId) return;
      roomId = roomId.replace(/['"]+/g, '').trim();
      
      client.join(roomId);

      let roomUsers = this.activeRooms.get(roomId);
      if (!roomUsers) {
        roomUsers = new Map(); 
        this.activeRooms.set(roomId, roomUsers);
      }
      
      roomUsers.set(client.id, { id: client.id, name: name, isHost: roomUsers.size === 0 });

      this.server.to(roomId).emit('roomStats', {
        roomId: roomId,
        users: Array.from(roomUsers.values()), 
      });

      client.to(roomId).emit('user-joined', client.id);
    }

  // Handle when someone closes the tab
  handleDisconnect(client: Socket) {
    this.activeRooms.forEach((users, roomId) => {
      if (users.has(client.id)) {
        users.delete(client.id);
        this.server.to(roomId).emit('user-left', client.id);
        this.server.to(roomId).emit('roomStats', { roomId, users: Array.from(users.values()) });
      }
    });
  }

  @SubscribeMessage('webrtc-signal')
  handleWebrtcSignal(@MessageBody() data: { target: string; signal: any }, @ConnectedSocket() client: Socket) {
    // CRITICAL FIX: Send the signal ONLY to the target, and tell them who it came from (caller)
    client.to(data.target).emit('webrtc-signal', { caller: client.id, signal: data.signal });
  }
}