// This file stays on the server. Never copy anything from it into /public, a log or an answer of the server.

// The admin of the store. The password itself is not written here, only its scrypt fingerprint.
// Change the password inside the admin panel (or make a new fingerprint: npm run password -- "new password").
export const ADMIN = { name: process.env.ADMIN_NAME || "Majed", pass: process.env.ADMIN_PASS || "443fcf9548e9e95f34918e713b8197b0:df90767bde7fa3a02d4d03d926a9a108417dacf6d8d67a70c00351c0270c4c61" };

// The secret of this store: it names its folder in Firestore (the same value is in firestore.rules) and signs the admin's login.
export const KEY = process.env.STORE_KEY || "F8Rq24Ka0m7pMdyOqjG6TpNc8FcZTGXUVxVvxRu4IcKKG59s";
