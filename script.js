document.addEventListener("DOMContentLoaded", function () {
  const photoItems = document.querySelectorAll(".photo-item");
  const resetBtn = document.getElementById("reset-btn");
  const downloadBtn = document.getElementById("download-btn");
  const saveToPhotosBtn = document.getElementById("save-to-photos-btn");
  const saveStatus = document.getElementById("save-status");
  const footerMeta = document.getElementById("footer-meta");
  const photoGrid = document.querySelector(".photo-grid");
  const MAX_IMAGE_DIMENSION = 3200;
  const JPEG_QUALITY = 0.97;
  let lastGeneratedFile = null;

  // Fungsi untuk menghitung jumlah foto yang diunggah
  function countUploadedPhotos() {
    let count = 0;
    photoItems.forEach((item) => {
      if (item.querySelector(".uploaded-image")) {
        count++;
      }
    });
    return count;
  }

  // Fungsi untuk mengupdate jumlah baris pada grid
  function updateGridRows() {
    const uploadedCount = countUploadedPhotos();
    let rows = 1;

    if (uploadedCount >= 3 && uploadedCount <= 4) {
      rows = 2;
    } else if (uploadedCount >= 5 && uploadedCount <= 6) {
      rows = 3;
    } else if (uploadedCount >= 7 && uploadedCount <= 8) {
      rows = 4;
    }

    // Hapus semua class rows sebelumnya
    photoGrid.classList.remove("rows-1", "rows-2", "rows-3", "rows-4");
    // Tambahkan class rows yang sesuai
    photoGrid.classList.add(`rows-${rows}`);

    // Layout khusus saat ada 5 foto: 2 - 1 (melebar) - 2
    photoGrid.classList.toggle("layout-1", uploadedCount === 1);
    photoGrid.classList.toggle("layout-3", uploadedCount === 3);
    photoGrid.classList.toggle("layout-5", uploadedCount === 5);
    photoGrid.classList.toggle("layout-7", uploadedCount === 7);
  }

  function formatReportTime() {
    const value = new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Makassar",
    }).format(new Date());

    return `${value.replace(" pukul ", " (")} WITA)`;
  }

  function updateReportMeta() {
    footerMeta.textContent = formatReportTime();
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
      img.onerror = (error) => {
        URL.revokeObjectURL(objectUrl);
        reject(error);
      };
      img.src = objectUrl;
      img.decoding = "async";
    });
  }

  async function downscaleImage(file) {
    const img = await loadImageFromFile(file);
    const longestSide = Math.max(img.naturalWidth, img.naturalHeight);
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / longestSide);
    const targetWidth = Math.round(img.naturalWidth * scale);
    const targetHeight = Math.round(img.naturalHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const isPng = file.type === "image/png";
    const mimeType = isPng ? "image/png" : "image/jpeg";
    const quality = isPng ? 1.0 : JPEG_QUALITY;

    return canvas.toDataURL(mimeType, quality);
  }

  function setupUploadInput(input, item) {
    const label = item.querySelector(`label[for="${input.id}"]`);
    if (label) {
      label.addEventListener("click", function (event) {
        event.preventDefault();
        input.click();
      });
    }

    input.addEventListener("change", async function (e) {
      const file = e.target.files[0];
      if (!file) {
        return;
      }

      try {
        const dataUrl = await downscaleImage(file);
        const img = document.createElement("img");
        img.src = dataUrl;
        img.classList.add("uploaded-image");

          img.onload = function () {
            item.innerHTML = "";
            item.classList.add("has-image");
            item.appendChild(img);

          const deleteBtn = document.createElement("button");
          deleteBtn.innerText = "Hapus";
          deleteBtn.classList.add("delete-btn");
          item.appendChild(deleteBtn);

          deleteBtn.addEventListener("click", function () {
            resetPhotoItem(item);
            updateGridRows(); // Update grid setelah menghapus foto
          });

          updateGridRows(); // Update grid setelah mengunggah foto
        };
      } catch (error) {
        console.error("Error processing image:", error);
      }
    });
  }

  function resetPhotoItem(item) {
    const index = item.dataset.index;
    item.classList.remove("has-image");
    item.style.removeProperty("aspect-ratio");
    item.innerHTML = `
      <input type="file" accept="image/*" class="upload-input" id="upload-input-${index}">
      <label for="upload-input-${index}" class="upload-label">Tambah foto ${index}</label>
    `;
    const newInput = item.querySelector(".upload-input");
    setupUploadInput(newInput, item);
  }

  photoItems.forEach((item) => {
    const input = item.querySelector(".upload-input");
    if (input) {
      setupUploadInput(input, item);
    }
  });

  resetBtn.addEventListener("click", function () {
    photoItems.forEach(resetPhotoItem);
    updateGridRows(); // Update grid setelah reset
  });

  downloadBtn.addEventListener("click", function () {
    updateReportMeta();
    const templateContainer = document.querySelector(".template-container");
    templateContainer.classList.add("downloading");

    // Add hidden class to empty boxes before download
    const photoItems = document.querySelectorAll(".photo-item");
    photoItems.forEach((item) => {
      const hasImage = item.querySelector(".uploaded-image");
      if (!hasImage) {
        item.classList.add("hidden-for-download");
      }
    });

    const outputScale = Math.max(2, Math.min(5, 2400 / templateContainer.clientWidth));
    const options = {
      scale: outputScale,
      useCORS: true,
      allowTaint: true,
      backgroundColor: null,
      logging: true,
      onclone: function (clonedDoc) {
        const clonedContainer = clonedDoc.querySelector(".template-container");
        Array.from(clonedContainer.querySelectorAll(".delete-btn")).forEach((btn) => {
          btn.style.display = "none";
        });

        // Hide empty boxes in cloned document
        Array.from(clonedContainer.querySelectorAll(".photo-item")).forEach((item) => {
          const hasImage = item.querySelector(".uploaded-image");
          if (!hasImage) {
            item.style.display = "none";
          }
        });
      },
    };

    html2canvas(templateContainer, options)
      .then((canvas) => new Promise((resolve, reject) => {
        canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG tidak dapat dibuat.")), "image/png");
      }))
      .then((blob) => {
        const filename = `laporan-atensi-${Date.now()}.png`;
        lastGeneratedFile = new File([blob], filename, { type: "image/png" });
        saveToPhotosBtn.hidden = false;
        saveStatus.textContent = "Tekan Simpan ke Foto untuk membuka menu berbagi, lalu pilih Simpan Gambar.";

        const downloadUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = filename;
        link.href = downloadUrl;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 60000);
      })
      .catch((error) => {
        console.error("Error generating canvas:", error);
      })
      .finally(() => {
        // Remove hidden class after download completes
        photoItems.forEach((item) => {
          item.classList.remove("hidden-for-download");
        });
        templateContainer.classList.remove("downloading");
      });
  });


  saveToPhotosBtn.addEventListener("click", async function () {
    if (!lastGeneratedFile) return;

    const shareData = {
      files: [lastGeneratedFile],
      title: "Kolase Rutan Kelas IIB Gianyar",
    };
    const canShareFile = typeof navigator.share === "function"
      && typeof navigator.canShare === "function"
      && navigator.canShare({ files: shareData.files });

    if (!canShareFile) {
      saveStatus.textContent = "Berkas PNG sudah diunduh. Buka di Files, lalu pilih Bagikan > Simpan Gambar.";
      return;
    }

    saveStatus.textContent = "Pilih Simpan Gambar pada menu berbagi.";
    try {
      await navigator.share(shareData);
    } catch (error) {
      if (error.name !== "AbortError") {
        saveStatus.textContent = "Berkas PNG tetap tersedia di Downloads. Buka lalu pilih Bagikan > Simpan Gambar.";
      }
    }
  });

  new Sortable(photoGrid, {
    animation: 150,
    ghostClass: "ghost",
    onEnd: function (evt) {
      const items = photoGrid.querySelectorAll(".photo-item");
      items.forEach((item, index) => {
        item.dataset.index = index + 1;
      });
    },
  });


});
