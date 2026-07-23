import { roomDataTest, expect } from '../../fixtures/roomDataFixture.js';

roomDataTest.describe('Room API', () => {
  roomDataTest('returns a list of available rooms', async ({ roomApiClient }) => {
    const { rooms } = await roomApiClient.getRooms();

    expect(Array.isArray(rooms)).toBe(true);
    expect(rooms.length).toBeGreaterThan(0);
  });

  roomDataTest('returns correct details for a specific room', async ({ roomApiClient, roomId }) => {
    const room = await roomApiClient.getRoom(roomId);

    expect(room.roomid).toBe(roomId);
    expect(typeof room.roomName).toBe('string');
    expect(typeof room.roomPrice).toBe('number');
  });
});
