//get the canvas and context
let canvas = document.getElementById("myCanvas");
let ctx = canvas.getContext("2d", {willReadFrequently: true});
let welcomeMsg = document.getElementById("welcomeContainer");
let imageControls = document.getElementById("imageControls");

//Palette
const palette = document.getElementById("palette");
let swatches = [];
const MAX_SWATCHES = 10;
let lastPaletteUpdate = 0;

//mode selector
let mode = "upload"; //default
let image;
let stream = null;

//orientation
let verticalCheckbox = document.getElementById("vertical");
let vertical = verticalCheckbox.checked;
function updateOrientation() {
    vertical = verticalCheckbox.checked;
    if (mode === "upload" && image) {
        drawImage(image);
    }
}

let invertOrderCheckbox = document.getElementById("invertSort");
let invertedSort = invertOrderCheckbox.checked;
function updateSortOrder() {
    invertedSort = invertOrderCheckbox.checked;
    if (mode === "upload" && image) {
        drawImage(image);
    }
}

let webcamBtn = document.getElementById("camera");
webcamBtn.addEventListener("click", function() {
    mode = "webcam";
    webcamBtn.classList.add("active");
    uploadBtn.classList.remove("active");
    initCameraMode();
})

let uploadBtn = document.getElementById("photos");
uploadBtn.classList.add("active");
uploadBtn.addEventListener("click", function() {
    webcamBtn.classList.remove("active");
    uploadBtn.classList.add("active");
    initUploadMode();
})

//input
photoInput = document.getElementById("photoInput");

//output
saveBtn = document.getElementById("savePhoto");
saveBtn.addEventListener("click", function() {
    canvas.toBlob((blob) => {

        const downloadLink = document.createElement("a");
        downloadLink.setAttribute("download", "stylized_photo.jpg")
        downloadLink.href = URL.createObjectURL(blob);
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
    })
})

//get threshold
const MAX_BRIGHTNESS = 765;
let thresholdSlider = document.getElementById("threshold");
let threshold = MAX_BRIGHTNESS - Number(thresholdSlider.value);
let thresholdLabel = document.getElementById("thresholdLabel");
let thresholdVal = document.getElementById("thresholdVal");

//centroids
let centroids = null;
let newCentroidToggle = true;

//Quantization
    let quantCheck = document.getElementById("isQuantized");
    let quantCheckLabel = document.getElementById("quantLabel");
    let isQuantized = quantCheck.checked; //bool for applying quantization

    let colorSlider = document.getElementById("colorAmt");
    let colorSliderLabel =  document.getElementById("colorAmtLabel");
    let colorSliderVal = document.getElementById("colorAmtVal");
    let colorAmt = Number(colorSlider.value);

    let iterationSlider = document.getElementById("iterations");
    let iterationSliderLabel =  document.getElementById("iterationsLabel");
    let iterationSliderVal =  document.getElementById("iterationsVal");
    let iterations = Number(iterationSlider.value);

    let smoothingSlider = document.getElementById("smoothing");
    let smoothingSliderLabel =  document.getElementById("smoothingLabel");
    let smoothingSliderVal =  document.getElementById("smoothingVal");
    let smoothing = Number(smoothingSlider.value);

    let samplingRatioSlider = document.getElementById("samplingRatio")
    let samplingRatioLabel =  document.getElementById("samplingRatioLabel");
    let samplingRatioVal =  document.getElementById("samplingRatioVal");
    let samplingRatio = Number(samplingRatioSlider.value);

    let quantSliders = [colorSlider, iterationSlider, smoothingSlider];
    let resetBtn = document.getElementById("resetCentroids");

    for (let s of quantSliders) {
        s.addEventListener("input", function () {
            // Update the variables based on ID
            if (s.id === "colorAmt") {
                colorAmt = Number(s.value);
                if (mode === "upload" && image) {
                    drawImage(image);
                } else {
                    newCentroidToggle = true;
                }
                colorSliderVal.innerHTML = s.value;
            }
            if (s.id === "iterations") {
                iterations = Number(s.value);
                if (mode === "upload" && image) {
                    drawImage(image);
                } else {
                    newCentroidToggle = true;
                }
                iterationSliderVal.innerHTML = s.value;
            }
            if (s.id === "smoothing") {
                smoothing = Number(s.value);
                smoothingSliderVal.innerHTML = s.value;
            }
        });
    }

    quantCheck.addEventListener("input", function() {
        isQuantized = quantCheck.checked;
        showQuantUI(isQuantized);
        if (mode === "upload" && image) {
            drawImage(image);
        }
    })

    resetBtn.addEventListener("click", function() {
        newCentroidToggle = true;
        if (mode === "upload" && image) {
            drawImage(image);
        }
    });

    thresholdSlider.addEventListener("input", function () {
        threshold = MAX_BRIGHTNESS - Number(thresholdSlider.value);
        thresholdVal.innerHTML = Math.floor(100*(Number(thresholdSlider.value) / MAX_BRIGHTNESS));
        if (mode === "upload") {
            drawImage(image);
        }
    })

    function showQuantUI(bool) {
        if(bool) {
            colorSlider.style.display = "block";
            colorSliderLabel.style.display = "block";
            colorSliderVal.style.display = "block";
            iterationSlider.style.display = "block";
            iterationSliderLabel.style.display = "block";
            iterationSliderVal.style.display = "block";
            resetBtn.style.display = "block";
            palette.style.display = "flex"
            if(mode === "webcam") {
                smoothingSlider.style.display = "block";
                smoothingSliderLabel.style.display = "block";
                smoothingSliderVal.style.display = "block";
                samplingRatioSlider.style.display = "block";
                samplingRatioLabel.style.display = "block";
                samplingRatioVal.style.display = "block";
            }
        } else {
            colorSlider.style.display = "none";
            colorSliderLabel.style.display = "none";
            colorSliderVal.style.display = "none";
            iterationSlider.style.display = "none";
            iterationSliderLabel.style.display = "none";
            iterationSliderVal.style.display = "none"
            smoothingSlider.style.display = "none";
            smoothingSliderLabel.style.display = "none";
            smoothingSliderVal.style.display = "none";
            samplingRatioSlider.style.display = "none";
            samplingRatioLabel.style.display = "none";
            samplingRatioVal.style.display = "none";
            resetBtn.style.display = "none";
            palette.style.display = "none"
        }
    }

    function showUI(bool) {
        if(bool) {
            imageControls.style.display = "flex";
            saveBtn.style.display = "block";
        } else {
            imageControls.style.display = "none";
            saveBtn.style.display = "none";
            showQuantUI(false);
        }
    }

//webcam
const webcam = document.getElementById("webcam");
let animationFrameId = null;

//small canvas for downsampling webcam footage when doing k-means quantization
let smallCanvas = document.getElementById("smallCanvas");
let smallCtx = smallCanvas.getContext("2d", {willReadFrequently: true});
smallCanvas.width = canvas.width * samplingRatio;
smallCanvas.height = canvas.height * samplingRatio;

samplingRatioSlider.addEventListener("input", function () {
    samplingRatio = Number(samplingRatioSlider.value);
    smallCanvas.width = canvas.width * samplingRatio;
    smallCanvas.height = canvas.height * samplingRatio;
    samplingRatioVal.innerHTML = samplingRatio;
})

function initCameraMode() {
    
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }

    resetParams();
    welcomeMsg.style.display = "none";

    startWebcam();

    webcam.onloadedmetadata = () => {
        canvas.width = webcam.videoWidth;
        canvas.height = webcam.videoHeight;
        
        showUI(true);
        canvas.style.display = "block";
        thresholdSlider.style.display = "block";
        thresholdLabel.style.display = "block";
        photoInput.style.display = "none"
        
        render(); // Start the loop
    };
}

async function startWebcam() {
    stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
    });

    webcam.srcObject = stream;
}

//upload mode
function initUploadMode() {
    mode = "upload";

    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }

    // Stop webcam stream
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    webcam.srcObject = null;

    resetParams();

    canvas.style.display = "none";
    thresholdSlider.style.display = "none";
    thresholdLabel.style.display = "none";
    photoInput.style.display = "block";
}

photoInput.addEventListener("change", function(e) {
    const file = e.target.files[0];
    const img = new Image();
    img.src = URL.createObjectURL(file);

    //wait for img to load
    img.onload = () => {
        image = img;
        drawImage(img);
        URL.revokeObjectURL(img.src);
    };

    //hide unused UI and show useful UI
    welcomeMsg.style.display = "none";
    showUI(true);
    canvas.style.display = "block";
    thresholdSlider.style.display = "block";
    thresholdLabel.style.display = "block";
    
});

//start
initUploadMode();
initPalette(MAX_SWATCHES);

//render 
function render() {
    if (mode !== "webcam") {
        return;
    }

    //mirror camera
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(webcam, -canvas.width, 0, canvas.width, canvas.height);
    ctx.restore();

    let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let rgba = imageData.data;

    if(isQuantized){
        smallCtx.drawImage(webcam, 0, 0, smallCanvas.width, smallCanvas.height);
        let smallData = smallCtx.getImageData(0,0,smallCanvas.width,smallCanvas.height);
        let smallRGBA = smallData.data;

        kMeansQuantizeWebcam(smallRGBA, rgba, webcam.videoWidth, webcam.videoHeight, colorAmt, iterations);
    }
    pixelSort(simpleThreshold(rgba, webcam.videoWidth ,webcam.videoHeight ,threshold).data, rgba, webcam.videoWidth, webcam.videoHeight, vertical);
    ctx.putImageData(imageData, 0, 0);

    animationFrameId = requestAnimationFrame(render);
}

//draw image
function drawImage(image) {
    canvas.width = image.width;
    canvas.height = image.height;

    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    imageData = ctx.getImageData(0,0,image.width, image.height);
    rgba = imageData.data;

    //display
    pixelSort(simpleThreshold(rgba,image.width,image.height,threshold).data,rgba,image.width,image.height, vertical);

        if(isQuantized){
            kMeansQuantize(rgba, image.width, image.height, colorAmt, iterations);
        }

    ctx.putImageData(imageData,0,0);
}

function resetParams() {
    quantCheck.checked = false;
    verticalCheckbox.checked = false;
    invertOrderCheckbox.checked = false;
    isQuantized = false;
    showUI(false);
    showQuantUI(false);
    thresholdSlider.value = 0;
    colorSlider.value = 4;
    iterationSlider.value = 5;
    smoothingSlider.value = .2;
    samplingRatioSlider.value = .1;
    threshold = MAX_BRIGHTNESS;
}


function simpleThreshold(rgba, w, h, threshold) {
    let output = new Uint8ClampedArray(rgba.length);

    for(let i = 0 ;i < rgba.length; i += 4){
        let value = (rgba[i] + rgba[i + 1] + rgba[i + 2] > threshold) ? 255 : 0;

        output[i] = value;
        output[i + 1] = value;
        output[i + 2] = value;
        output[i + 3] = rgba[i + 3];
    }

    return new ImageData(output, w, h);
}

function pixelSort(mask, rgba, w, h, vertical) {

    const outerLimit = vertical ? w : h;
    const step = vertical ? w * 4 : 4;        

    for (let outer = 0; outer < outerLimit; outer++) {

        let lineStart = vertical ? outer * 4: outer * w * 4;

        let lineEnd = vertical ? (h - 1) * w * 4 + outer * 4 + 4: lineStart + w * 4;

        let startPos, endPos;
        let index = lineStart;

        while (index < lineEnd) {

            // find next selected pixel
            while (index < lineEnd && mask[index] <= 0) {
                index += step;
            }

            startPos = index;

            // find next culled pixel or line end
            while (index < lineEnd && mask[index] > 0) {
                index += step;
            }

            endPos = index;

            let spanArr = [];
            let spanLength = (endPos - startPos) / step;

            for (let i = 0; i < spanLength; i++) {

                let base = startPos + i * step;

                let pixel = [];
                pixel[0] = rgba[base];
                pixel[1] = rgba[base + 1];
                pixel[2] = rgba[base + 2];
                pixel[3] = rgba[base + 3];

                pixel[4] = rgba[base] * 0.2126 + rgba[base + 1] * 0.7152 + rgba[base + 2] * 0.0722;
                spanArr.push(pixel);
            }

            if(invertedSort) {
                spanArr.sort((a, b) => b[4] - a[4]);
            } else {
                spanArr.sort((a, b) => a[4] - b[4]);
            }

            for (let i = 0; i < spanLength; i++) {
                let base = startPos + i * step;

                rgba[base]     = spanArr[i][0];
                rgba[base + 1] = spanArr[i][1];
                rgba[base + 2] = spanArr[i][2];
                rgba[base + 3] = spanArr[i][3];
            }
        }
    }
}

function kMeansQuantize(rgba, w, h, k, n) {

    const rSum = 3;
    const gSum = 4;
    const bSum = 5;
    const count = 6;

    //find inital centroids
    let centroids = [];
    for (let i = 0; i < k; i++) {
        // Pick a random pixel index 
        let pixelIndex = Math.floor(Math.random() * (w * h));

        // Multiply by 4 to get the actual starting position in the RGBA array
        let rIndex = pixelIndex * 4;

        //Extract the RGB values
        let cn = [
            rgba[rIndex],     // r
            rgba[rIndex + 1], // g
            rgba[rIndex + 2],  // b
            0, //rSum
            0, //gSum
            0, //bSum
            0 //count
        ];

        //Store in array
        centroids.push(cn);
    }

    for (let iterations = 0; iterations < n; iterations++) {

        for (let c = 0; c < k; c++) {
            centroids[c][rSum] = 0;
            centroids[c][gSum] = 0;
            centroids[c][bSum] = 0;
            centroids[c][count] = 0;
        }

        for (let i = 0; i < rgba.length; i += 4) {

            let minDist = Infinity;
            let closestIndex = 0;

            //rgb for pixel
            let r = rgba[i];
            let g = rgba[i + 1];
            let b = rgba[i + 2];

            for (let j = 0; j < k; j++) {

                //rgb for centroid
                let cr = centroids[j][0];
                let cg = centroids[j][1];
                let cb = centroids[j][2];

                //distance calccc
                let dr = r - cr;
                let dg = g - cg;
                let db = b - cb;
                let d = dr * dr + dg * dg + db * db;

                if (d < minDist) {
                    minDist = d;
                    closestIndex = j;
                }
            }

            centroids[closestIndex][rSum] += r;
            centroids[closestIndex][gSum] += g;
            centroids[closestIndex][bSum] += b;
            centroids[closestIndex][count]++;
        }

        //update centroids
        for (let c of centroids) {
            let pixelCount = c[count];

            if (pixelCount > 0) {
                c[0] = c[rSum] / pixelCount;
                c[1] = c[gSum] / pixelCount;
                c[2] = c[bSum] / pixelCount;
            }
        }
    }

    //final pass to apply quantized colors
    for (let i = 0; i < rgba.length; i += 4) {

        let minDist = Infinity;
        let closestIndex = 0;

        //rgb for pixel
        let r = rgba[i];
        let g = rgba[i + 1];
        let b = rgba[i + 2];

        for (let j = 0; j < k; j++) {

            //rgb for centroid
            let cr = centroids[j][0];
            let cg = centroids[j][1];
            let cb = centroids[j][2];

            //distance calccc
            let dr = r - cr;
            let dg = g - cg;
            let db = b - cb;
            let d = dr * dr + dg * dg + db * db;

            if (d < minDist) {
                minDist = d;
                closestIndex = j;
            }
        }

        //apply new quantized colour
        rgba[i] = centroids[closestIndex][0];
        rgba[i + 1] = centroids[closestIndex][1];
        rgba[i + 2] = centroids[closestIndex][2];
    }
    renderPalette(centroids);
}

function kMeansQuantizeWebcam(sampleRGBA ,rgba, w, h, k, n) {

    const rSum = 3;
    const gSum = 4;
    const bSum = 5;
    const count = 6;

    if (!centroids || newCentroidToggle) {
        centroids = initializeRandomCentroids(sampleRGBA, k);
        newCentroidToggle = false;
    }

    for (let iter = 0; iter < n; iter++) {

        for (let c = 0; c < k; c++) {
            centroids[c][rSum] = 0;
            centroids[c][gSum] = 0;
            centroids[c][bSum] = 0;
            centroids[c][count] = 0;
        }

        for (let i = 0; i < sampleRGBA.length; i += 4) {

            let minDist = Infinity;
            let closestIndex;

            //rgb for pixel
            let r = sampleRGBA[i];
            let g = sampleRGBA[i + 1];
            let b = sampleRGBA[i + 2];

            for (let j = 0; j < k; j++) {

                //rgb for centroid
                let cr = centroids[j][0];
                let cg = centroids[j][1];
                let cb = centroids[j][2];

                //distance calccc
                let dr = r - cr;
                let dg = g - cg;
                let db = b - cb;
                let d = dr * dr + dg * dg + db * db;

                if (d < minDist) {
                    minDist = d;
                    closestIndex = j;
                }
            }

            centroids[closestIndex][rSum] += r;
            centroids[closestIndex][gSum] += g;
            centroids[closestIndex][bSum] += b;
            centroids[closestIndex][count]++;
        }

        //update centroids
        for (let centroid of centroids) {
            let pixelCount = centroid[count];

            if (pixelCount > 0) {
                let newR = centroid[rSum] / pixelCount;
                let newG = centroid[gSum] / pixelCount;
                let newB = centroid[bSum] / pixelCount;

                centroid[0] = centroid[0] * (1 - smoothing) + newR * smoothing;
                centroid[1] = centroid[1] * (1 - smoothing) + newG * smoothing;
                centroid[2] = centroid[2] * (1 - smoothing) + newB * smoothing;
            }
        }
    }

    //final pass to apply quantized colors
    for (let i = 0; i < rgba.length; i += 4) {

        let minDist = Infinity;
        let closestIndex;

        //rgb for pixel
        let r = rgba[i];
        let g = rgba[i + 1];
        let b = rgba[i + 2];

        for (let j = 0; j < k; j++) {

            //rgb for centroid
            let cr = centroids[j][0];
            let cg = centroids[j][1];
            let cb = centroids[j][2];

            //distance calccc
            let dr = r - cr;
            let dg = g - cg;
            let db = b - cb;
            let d = dr * dr + dg * dg + db * db;

            if (d < minDist) {
                minDist = d;
                closestIndex = j;
            }
        }

        //apply new quantized colour
        rgba[i] = centroids[closestIndex][0];
        rgba[i + 1] = centroids[closestIndex][1];
        rgba[i + 2] = centroids[closestIndex][2];
    }
    renderPalettePeriodically(centroids);
}

function initializeRandomCentroids(sampleRGBA, k) {
    let centroids = [];
    //find inital centroids
    for (let i = 0; i < k; i++) {

        // Pick a random pixel index 
        let pixelIndex = Math.floor(Math.random() * (sampleRGBA.length / 4));

        // Multiply by 4 to get the actual starting position in the RGBA array
        let rIndex = pixelIndex * 4;

        //Extract the RGB values
        let cn = [
            sampleRGBA[rIndex],     // r
            sampleRGBA[rIndex + 1], // g
            sampleRGBA[rIndex + 2],  // b
            0, //rSum
            0, //gSum
            0, //bSum
            0 //count
        ];

        //Store in array
        centroids.push(cn);
    }
    return centroids;
}

function handleResize() {
    if (!image) return; // Only resize if an image is loaded

    const maxWidth = window.innerWidth * 0.95;
    const maxHeight = window.innerHeight * 0.5; // Reserve space for UI

    const scale = Math.min(
        maxWidth / image.width,
        maxHeight / image.height
    );

    canvas.width = image.width * scale;
    canvas.height = image.height * scale;

    drawImage(image);
}

function initPalette(max) {
  palette.innerHTML = "";
  swatches = [];
  for (let i = 0; i < max; i++) {
    const swatch = document.createElement("div");
    swatch.className = "palette-swatch";
    palette.appendChild(swatch);
    swatches.push(swatch);
  }
}

function renderPalette(centroids) {
  for (let i = 0; i < MAX_SWATCHES; i++) {
    if (i < centroids.length) {
      const c = centroids[i];
      swatches[i].style.display = "block";
      swatches[i].style.backgroundColor = `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
    } else {
      swatches[i].style.display = "none";
    }
  }
}

function renderPalettePeriodically(centroids) {
  const now = performance.now();
  if (now - lastPaletteUpdate < 200) return; //5 times per second
  renderPalette(centroids);
  lastPaletteUpdate = now;
}

// Listen for window resize and orientation changes
window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', handleResize);