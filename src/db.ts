import { UserHistoryItem, BotUser } from './types.js';

// In-memory store with graceful persistence structures
class BotDatabase {
  private userHistories: Map<number, UserHistoryItem[]> = new Map();
  private users: Map<number, BotUser> = new Map();
  private stats = {
    totalChecks: 0,
    successfulChecks: 0,
    failedChecks: 0,
    startTime: new Date().toISOString()
  };

  addUser(userId: number, username?: string, firstName?: string) {
    const now = new Date().toISOString();
    if (!this.users.has(userId)) {
      this.users.set(userId, {
        userId,
        username,
        firstName,
        joinedAt: now,
        lastActive: now
      });
    } else {
      const user = this.users.get(userId)!;
      user.lastActive = now;
      if (username) user.username = username;
      if (firstName) user.firstName = firstName;
    }
  }

  addHistory(userId: number, item: UserHistoryItem) {
    const history = this.userHistories.get(userId) || [];
    // Keep last 10 checks per user
    history.unshift(item);
    if (history.length > 10) {
      history.pop();
    }
    this.userHistories.set(userId, history);
    this.stats.totalChecks++;
  }

  recordSuccess() {
    this.stats.successfulChecks++;
  }

  recordFailure() {
    this.stats.failedChecks++;
  }

  getUserHistory(userId: number): UserHistoryItem[] {
    return this.userHistories.get(userId) || [];
  }

  getStats() {
    return {
      ...this.stats,
      totalUsers: this.users.size,
      activeUsers: this.users.size
    };
  }

  getAllUsers(): BotUser[] {
    return Array.from(this.users.values());
  }
}

export const db = new BotDatabase();
