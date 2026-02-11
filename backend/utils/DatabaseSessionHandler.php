<?php
// File: backend/utils/DatabaseSessionHandler.php
// Custom session handler to store sessions in database

class DatabaseSessionHandler implements SessionHandlerInterface {
    private $db;
    private $table = 'sessions';
    private $maxLifetime = 86400; // 24 hours
    
    public function __construct($db) {
        $this->db = $db;
    }
    
    /**
     * Open session
     */
    public function open($savePath, $sessionName): bool {
        return true;
    }
    
    /**
     * Close session
     */
    public function close(): bool {
        return true;
    }
    
    /**
     * Read session data
     */
    public function read($sessionId): string|false {
        try {
            $stmt = $this->db->prepare(
                "SELECT data FROM {$this->table} WHERE id = ? AND last_activity > ?"
            );
            $minActivity = time() - $this->maxLifetime;
            $stmt->execute([$sessionId, $minActivity]);
            
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($result) {
                return $result['data'];
            }
            
            return '';
        } catch (PDOException $e) {
            // If table doesn't exist, return empty (fallback to file sessions)
            if ($e->getCode() === '42S02') {
                error_log('Sessions table does not exist. Run migrate_sessions.php');
                return '';
            }
            error_log('Session read error: ' . $e->getMessage());
            return '';
        }
    }
    
    /**
     * Write session data
     */
    public function write($sessionId, $data): bool {
        try {
            // Decode session data to get user_id
            $userId = null;
            if (!empty($data)) {
                // Parse PHP session data format
                $sessionArray = [];
                session_decode($data);
                if (isset($_SESSION['userId'])) {
                    $userId = $_SESSION['userId'];
                }
            }
            
            $ipAddress = $_SERVER['REMOTE_ADDR'] ?? null;
            $userAgent = isset($_SERVER['HTTP_USER_AGENT']) ? substr($_SERVER['HTTP_USER_AGENT'], 0, 255) : null;
            $lastActivity = time();
            
            // Use INSERT ... ON DUPLICATE KEY UPDATE for upsert
            $stmt = $this->db->prepare("
                INSERT INTO {$this->table} (id, data, user_id, ip_address, user_agent, last_activity, created_at)
                VALUES (?, ?, ?, ?, ?, ?, NOW())
                ON DUPLICATE KEY UPDATE
                    data = VALUES(data),
                    user_id = VALUES(user_id),
                    ip_address = VALUES(ip_address),
                    user_agent = VALUES(user_agent),
                    last_activity = VALUES(last_activity)
            ");
            
            $stmt->execute([
                $sessionId,
                $data,
                $userId,
                $ipAddress,
                $userAgent,
                $lastActivity
            ]);
            
            return true;
        } catch (PDOException $e) {
            // If table doesn't exist, fail silently (fallback to file sessions)
            if ($e->getCode() === '42S02') {
                error_log('Sessions table does not exist. Run migrate_sessions.php');
                return true; // Return true to not break the app
            }
            error_log('Session write error: ' . $e->getMessage());
            return false;
        }
    }
    
    /**
     * Destroy session
     */
    public function destroy($sessionId): bool {
        try {
            $stmt = $this->db->prepare("DELETE FROM {$this->table} WHERE id = ?");
            $stmt->execute([$sessionId]);
            return true;
        } catch (PDOException $e) {
            error_log('Session destroy error: ' . $e->getMessage());
            return false;
        }
    }
    
    /**
     * Garbage collection - remove old sessions
     */
    public function gc($maxLifetime): int|false {
        try {
            $stmt = $this->db->prepare(
                "DELETE FROM {$this->table} WHERE last_activity < ?"
            );
            $oldTime = time() - $maxLifetime;
            $stmt->execute([$oldTime]);
            return $stmt->rowCount();
        } catch (PDOException $e) {
            error_log('Session GC error: ' . $e->getMessage());
            return 0;
        }
    }
    
    /**
     * Get all active sessions for a user
     */
    public function getUserSessions($userId) {
        try {
            $stmt = $this->db->prepare("
                SELECT id, ip_address, user_agent, last_activity, created_at 
                FROM {$this->table} 
                WHERE user_id = ? AND last_activity > ?
                ORDER BY last_activity DESC
            ");
            $minActivity = time() - $this->maxLifetime;
            $stmt->execute([$userId, $minActivity]);
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            error_log('Get user sessions error: ' . $e->getMessage());
            return [];
        }
    }
    
    /**
     * Destroy all sessions for a user
     */
    public function destroyUserSessions($userId) {
        try {
            $stmt = $this->db->prepare("DELETE FROM {$this->table} WHERE user_id = ?");
            $stmt->execute([$userId]);
            return true;
        } catch (PDOException $e) {
            error_log('Destroy user sessions error: ' . $e->getMessage());
            return false;
        }
    }
}
