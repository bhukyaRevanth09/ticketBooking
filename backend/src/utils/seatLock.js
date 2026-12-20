// backend/utils/seatLock.js
// Temporary seat locks in Redis. A lock = "this seat is being held for a user
// who is checking out". Redis is only the short-term hold; MySQL stays the
// source of truth for booked seats.

import crypto from "node:crypto";
import redisClient from "../config/redis.js";

export const SEAT_LOCK_TTL_SECONDS = 300; // 5 minutes

// {showId} is a hash tag: keeps every key of one show in the same slot
// if you ever move to Redis Cluster.
const seatKey = (showId, seatId) => `seat-lock:{${showId}}:${seatId}`;
const ownerKey = (showId, token) => `seat-lock-owner:{${showId}}:${token}`;

/* ---------------------------------------------------------------------
   Lua scripts. Redis runs a script as ONE uninterruptible step, so no
   other client can sneak in between the "check" and the "set".
--------------------------------------------------------------------- */

// KEYS = [seatKey1 ... seatKeyN, ownerKey]   ARGV = [token, ttlSeconds]
// returns 1 = locked, 0 = at least one seat is held by someone else
const LOCK_SCRIPT = `
local token = ARGV[1]
local ttl = tonumber(ARGV[2])
local owner = KEYS[#KEYS]
local count = #KEYS - 1

-- 1) refuse (and change nothing) if any seat belongs to another user
for i = 1, count do
    local holder = redis.call('GET', KEYS[i])
    if holder and holder ~= token then
        return 0
    end
end

-- 2) free the seats this same user held before (they changed their mind)
local old = redis.call('SMEMBERS', owner)
for _, key in ipairs(old) do
    if redis.call('GET', key) == token then
        redis.call('DEL', key)
    end
end
redis.call('DEL', owner)

-- 3) lock the new seats
for i = 1, count do
    redis.call('SET', KEYS[i], token, 'EX', ttl)
    redis.call('SADD', owner, KEYS[i])
end
redis.call('EXPIRE', owner, ttl)

return 1
`;

// KEYS = [ownerKey]   ARGV = [token]
// deletes only seats that still carry THIS token
const RELEASE_SCRIPT = `
local token = ARGV[1]
local members = redis.call('SMEMBERS', KEYS[1])
local released = 0
for _, key in ipairs(members) do
    if redis.call('GET', key) == token then
        redis.call('DEL', key)
        released = released + 1
    end
end
redis.call('DEL', KEYS[1])
return released
`;

// All-or-nothing lock for a list of seats.
// Returns { locked: true, lockToken, expiresIn } or { locked: false }
export const lockSeats = async ({ showId, seatIds, lockToken }) => {
    const token = lockToken || crypto.randomUUID();



    const keys = [
        ...seatIds.map((seatId) => seatKey(showId, seatId)),
        ownerKey(showId, token),
    ];

    const result = await redisClient.eval(LOCK_SCRIPT, {
        keys,
        arguments: [token, String(SEAT_LOCK_TTL_SECONDS)],
    });

    if (result !== 1) {
        return { locked: false };
    }

    return {
        locked: true,
        lockToken: token,
        expiresIn: SEAT_LOCK_TTL_SECONDS,
    };
};

// Give the seats back (after booking is saved, or when the user leaves)
export const releaseSeats = async ({ showId, lockToken }) => {
    if (!lockToken) return 0;

    return redisClient.eval(RELEASE_SCRIPT, {
        keys: [ownerKey(showId, lockToken)],
        arguments: [lockToken],
    });
};

// Use before payment / booking: does this token still own ALL these seats?
export const verifyLock = async ({ showId, seatIds, lockToken }) => {
    if (!lockToken || !seatIds.length) {
        return { valid: false, expiresIn: 0 };
    }

    const keys = seatIds.map((seatId) => seatKey(showId, seatId));
    const holders = await redisClient.mGet(keys);

    const valid = holders.every((holder) => holder === lockToken);

    if (!valid) {
        return { valid: false, expiresIn: 0 };
    }

    const expiresIn = await redisClient.ttl(keys[0]);

    return { valid: true, expiresIn: Math.max(expiresIn, 0) };
};

// For the seat map: which of these seats are locked, and by which token?
// Returns Map(seatId -> token)
export const getLockedSeats = async ({ showId, seatIds }) => {
    const locked = new Map();

    if (!seatIds.length) return locked;

    const holders = await redisClient.mGet(
        seatIds.map((seatId) => seatKey(showId, seatId)),
    );

    holders.forEach((holder, index) => {
        if (holder) locked.set(Number(seatIds[index]), holder);
    });

    return locked;
};