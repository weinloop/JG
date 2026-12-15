# R10 · Cluster / 热点 / Lua / Stream（全覆盖延展）

> [规划](../2027上半年案例学习与必背规划) · [目录](./index) · [卡B](./卡B-Redis全覆盖)

**导航：** [←](./R09-高并发组合) · [→ E01](./E01-边缘消息与数据管道)

## 今日目标
Cluster 与哨兵差异；雪崩已在R06；本页补槽、热点、Lua、Stream、限流。

## 必背块
Cluster：16384槽；CRC16%16384；MOVED/ASK；gossip选主；多主分片解决写与容量  
哨兵：单主HA，不解决写压  
热点：本地缓存、拆key多副本、限流、读写分离  
MULTI不回滚无分支；Lua原子可分支减RTT  
Stream：消费组+ACK+Pending，可回溯；Pub/Sub不持久  
限流：固定窗口INCR；滑动ZSET；令牌桶Lua  
bigkey：拆分、UNLINK；ACL禁危险命令

## 练习（落地）
默写 Cluster vs 哨兵；写 Lua 相对事务的两点优势；Stream vs Pub/Sub 一句。

## 详解原文
[预测§5](../redis专题/5.预测与未考点) · [卡B](./卡B-Redis全覆盖)

## 验收
- [ ] 必背块闭卷过关
- [ ] 练习已手写
