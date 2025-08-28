import { ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

export async function POST(req) {
  try {

    const form = await req.formData();
    const file = form.get("file");
    if(!file){
        return Response.json({error: "No File Selected"}, {status: 400})
    }

    const type = file.type || "application/octet-stream";
    if (!type.startsWith("image/")) {
      return Response.json({ error: "Only images allowed" }, { status: 400 });
    }

     const bytes = await file.arrayBuffer()
    const ext = (type.split("/")[1] || "jpg").toLowerCase();
    const key = `uploads/${Date.now()}-${Math.round(Math.random()*1e6)}.${ext}`;

    await s3.send(new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET,
        Key: key,
        Body: Buffer.from(bytes),
        ContentType: type
    }))

    return Response.json(
      { error: "S3 file Uploaded"},
      { status: 200 }
    );


  } catch (e){
    console.error(e);
    return Response.json(
      { error: "S3 upload failed", details: String(e) },
      { status: 500 }
    );
  }
}



// Toggle this for your use-case
const IS_BUCKET_PUBLIC = true; // set false if private (signed URLs)

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const continuationToken = searchParams.get("cursor") || undefined;
    const maxKeys = Number(searchParams.get("limit") || 20);

    const prefix = process.env.AWS_S3_PREFIX || ""; // e.g., "uploads/"
    const res = await s3.send(new ListObjectsV2Command({
      Bucket: process.env.AWS_S3_BUCKET,
      Prefix: prefix,
      ContinuationToken: continuationToken,
      MaxKeys: maxKeys,
    }));

    const items = await Promise.all(
      (res.Contents || [])
        // Ignore "directory" placeholders
        .filter(obj => obj.Key && !obj.Key.endsWith("/"))
        .map(async (obj) => {
          const key = obj.Key;

          if (IS_BUCKET_PUBLIC) {
            // Public URL pattern (path-style URL also works)
            const url = `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
            return {
              key,
              url,
              size: obj.Size,
              lastModified: obj.LastModified,
            };
          } else {
            // Private: create a short-lived signed URL
            const url = await getSignedUrl(
              s3,
              new GetObjectCommand({
                Bucket: process.env.AWS_S3_BUCKET,
                Key: key,
              }),
              { expiresIn: 60 } // seconds
            );
            return {
              key,
              url,
              size: obj.Size,
              lastModified: obj.LastModified,
            };
          }
        })
    );

    return Response.json({
      items,
      // For "Load more" pagination:
      nextCursor: res.IsTruncated ? res.NextContinuationToken : null,
    });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Failed to list S3 objects" }, { status: 500 });
  }
}