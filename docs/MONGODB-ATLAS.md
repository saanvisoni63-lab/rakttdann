# MongoDB Atlas setup

This guide connects the BloodBridge API to a production MongoDB Atlas cluster. Local development can skip this entirely because `USE_IN_MEMORY_DB=true` starts a real local MongoDB binary with persistent storage.

## 1. Create a cluster

1. Sign in at [MongoDB Atlas](https://www.mongodb.com/atlas/database) and create a project, e.g. `BloodBridge`.
2. Create a **Shared (M0)** cluster or a paid tier. Choose a provider/region close to where you deploy the API.
3. Wait until the cluster status is **Active**.

## 2. Create a database user

1. Open **Database Access** in the Atlas sidebar.
2. Click **Add new database user**.
3. Choose **Password** authentication and generate a strong password. Save it in your password manager.
4. Grant **Read and write to any database** (or `readWrite` on the `bloodbridge` database specifically).
5. Click **Add User**.

> Use a dedicated app user. Do not use your Atlas account password.

## 3. Allow network access

1. Open **Network Access**.
2. Click **Add IP Address**.
3. For local development, use **Add My Current IP Address**.
4. For Render/Vercel deployments with dynamic egress IPs, add `0.0.0.0/0` and enable Atlas's **Access through AWS PrivateLink** only if you have configured it. `0.0.0.0/0` is the simplest option for shared tiers; restrict it later if your provider supports static egress IPs.
5. Confirm and wait for the entry to become **Active**.

## 4. Get the connection string

1. Open **Database** → **Connect** for your cluster.
2. Choose **Connect your application**.
3. Driver: **Node.js**, version **6.x or later**.
4. Copy the URI. It looks like:

```text
mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

5. Replace `<username>` and `<password>` with the database user credentials. If the password contains reserved characters (`@ : / ? # [ ]`), URL-encode them. For example, `p@ss:word` becomes `p%40ss%3Aword`.
6. Append the database name `bloodbridge` before the query string:

```text
mongodb+srv://bbuser:p%40ssword@cluster0.xxxxx.mongodb.net/bloodbridge?retryWrites=true&w=majority
```

## 5. Configure the API

Edit `server/.env`:

```dotenv
PORT=5001
NODE_ENV=production
MONGO_URI=mongodb+srv://bbuser:p%40ssword@cluster0.xxxxx.mongodb.net/bloodbridge?retryWrites=true&w=majority
USE_IN_MEMORY_DB=false
JWT_SECRET=<long-random-secret>
JWT_EXPIRES=7d
CLIENT_URL=https://your-frontend.vercel.app
```

Important:

- `USE_IN_MEMORY_DB` must be `false` (or unset) when `MONGO_URI` is set.
- Never commit the real `.env`. `.gitignore` already excludes it; only `.env.example` should be committed.
- Generate a fresh JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 6. Start and verify

```bash
npm --prefix server install
npm --prefix server run start
```

Successful startup logs:

```text
[db] Connecting to configured MongoDB instance...
[db] MongoDB connected: cluster0-shard-00-00.xxxxx.mongodb.net
[server] BloodBridge API running on http://localhost:5001
```

Check the API:

```bash
curl http://localhost:5001/health
curl http://localhost:5001/api/stats
```

Seed demo data if desired:

```bash
npm run seed
```

Then verify collections in Atlas under **Database → bloodbridge**: `users`, `donors`, `bloodrequests`, `notifications`, `passwordresettokens`, `contactmessages`.

## 7. Indexes

Mongoose creates the application indexes automatically after the models load. The important ones are:

| Collection | Indexes |
| --- | --- |
| `users` | unique `email`, `role`, `createdAt` |
| `donors` | unique `userId`, `bloodGroup + isAvailable + verificationStatus`, `city + state`, `pincode`, `createdAt` |
| `bloodrequests` | `requestId` (unique), `requesterId`, `status`, `createdAt`, `city + bloodGroup + status`, `status + emergencyLevel` |
| `notifications` | `userId`, `isRead`, `userId + createdAt` |
| `passwordresettokens` | `userId`, `expiresAt` TTL (`expireAfterSeconds: 0`) |
| `contactmessages` | `createdAt` |

If you prefer to pre-create them, run a one-off Node script that imports the models and calls `Model.syncIndexes()` after connecting with the same `MONGO_URI`.

## 8. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `MongoServerError: Authentication failed` | Wrong username/password or special characters not URL-encoded. Verify the Atlas database user. |
| `MongoServerError: connection ... timed out` | IP not in Network Access, wrong cluster hostname, or firewall/proxy blocking outbound 27017. |
| `querySrv ENOTFOUND ...` | DNS cannot resolve the `mongodb+srv` record. Check the URI and network/DNS. |
| `MongooseError: Operation users.findOne() buffering timed out` | `connectDB()` did not complete; check startup logs and `MONGO_URI`. |
| Seed reports duplicate key | Database already has demo records. Drop the database or use unique admin credentials. |
| `USE_IN_MEMORY_DB=true` still starts local DB | Unset it or set it to `false` in the environment used by the process. |

## 9. Production checklist

- Use a strong, unique `JWT_SECRET`.
- Set `NODE_ENV=production`.
- Restrict Atlas network access as tightly as your hosting provider allows.
- Keep the admin seed password out of source control and rotate it after first login.
- Configure SMTP so password reset emails are actually delivered.
- Back up the cluster or enable Atlas backups on paid tiers.
