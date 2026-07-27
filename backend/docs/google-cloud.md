the application should get service account wth role roles/storage.objectAdmin

| Bucket | Contents | Access |
|---|---|---|
| `nextalk-public-assets` | Profile pictures, group avatars | Public read, IAM-restricted write (your backend only) |
| `nextalk-media` | Chat attachments (images, files, voice messages) | Fully private — served only via short-lived signed URLs |

