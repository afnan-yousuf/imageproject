"use client";
import { Galada } from "next/font/google";
import Image from "next/image";
import { useEffect, useState } from "react";

export default function Home() {
  const [gallery, setGallery] = useState([]);
  const [gallerys3, setGallerys3] = useState([]);
  const [file, setFile] = useState(null);
  const [load, setLoad] = useState(false)

  useEffect(() => {
    fetch("/api/images/local")
      .then((r) => r.json())
      .then((data) => {
        setGallery(data);
        console.log(data)
      });
  }, [load]);

  useEffect(() => {
    fetch("/api/images/s3")
      .then((r) => r.json())
      .then((data) => {
        setGallerys3(data.items);
        
      });
  }, []);

  function handleUploadLocal(e) {
    e.preventDefault();
    if(!file) return;
    const fd = new FormData();
    fd.append("file", file)
    const res = fetch("/api/images/local",{method: "POST", body: fd})
    setLoad(!load)
  }


  function handleUploadS3(e){
     e.preventDefault();
    if(!file) return;
    const fd = new FormData();
    fd.append("file", file)
    const res = fetch("/api/images/s3",{method: "POST", body: fd})
  }

  return (
    <div className="flex justify-center flex-col">
      <form className="flex gap-2 align-item-center">
        <input
          className="border mt-5 p-2"
          type="file"
          accept="images/*"
          onChange={(e) => setFile(e.target.files[0])}
        />
        <input
          className="border mt-5 p-2 bg-green-500 text-white cursor-pointer rounded-lg"
          type="submit"
          value="Upload Local"
          onClick={handleUploadLocal}
        />


          <input
          className="border mt-5 p-2 bg-green-500 text-white cursor-pointer rounded-lg"
          type="submit"
          value="Upload S3"
          onClick={handleUploadS3}
        />
      </form>

      <h1 className="text-5xl text-center mb-6 font-bold">Local Gallery</h1>

      <div className="flex justify-around">
        {gallery.length > 0
          ? gallery.map((src, i) => {
              return (
                <Image
                  key={i}
                  src={src}
                  alt={`img${i}`}
                  width="200"
                  height="200"
                  priority
                />
              );
            })
          : "Loading..."}
      </div>

<h1 className="text-5xl text-center mb-6 font-bold">Cloud Gallery</h1>

      <div className="flex justify-around">
        
        {gallerys3.length > 0
          ? gallerys3.map((src, i) => {
              return (
                <Image
                  key={i}
                  src={src.url}
                  alt={`img${i}`}
                  width="200"
                  height="200"
                  priority
                />
                
              )
            })
          : "Loading..."}
      </div>
    </div>
  );
}
