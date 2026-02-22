//get the canvas and context
let canvas = document.getElementById("myCanvas");
let ctx = canvas.getContext("2d", {willReadFrequently: true});

//mode selector
let mode = "upload"; //default
let image;
let stream = null;

let webcamBtn = document.getElementById("camera");
webcamBtn.addEventListener("click", () => {
    mode = "webcam";
    webcamBtn.classList.add("active");
    uploadBtn.classList.remove("active");
    initCameraMode();
})

let uploadBtn = document.getElementById("photos");
uploadBtn.classList.add("active");
uploadBtn.addEventListener("click", () => {
    webcamBtn.classList.remove("active");
    uploadBtn.classList.add("active");
    initUploadMode();
})

//input
photoInput = document.getElementById("photoInput");

//get threshold
const MAX_BRIGHTNESS = 765;
let thresholdSlider = document.getElementById("threshold");
let threshold = MAX_BRIGHTNESS - Number(thresholdSlider.value);
let thresholdLabel = document.getElementById("thresholdLabel");

//centroids
let centroids = null;
let newCentroidToggle = true;

//Quantization
    let quantCheck = document.getElementById("isQuantized");
    let quantCheckLabel = document.getElementById("quantLabel");
    let isQuantized = quantCheck.checked; //bool for applying quantization

    let colorSlider = document.getElementById("colorAmt");
    let colorSliderLabel =  document.getElementById("colorAmtLabel");
    let colorAmt = Number(colorSlider.value);

    let iterationSlider = document.getElementById("iterations");
    let iterationSliderLabel =  document.getElementById("iterationsLabel");
    let iterations = Number(iterationSlider.value);

    let smoothingSlider = document.getElementById("smoothing");
    let smoothingSliderLabel =  document.getElementById("smoothingLabel");
    let smoothing = Number(smoothingSlider.value);

    let samplingRatioSlider = document.getElementById("samplingRatio")
    let samplingRatioLabel =  document.getElementById("samplingRatioLabel");
    let samplingRatio = Number(samplingRatioSlider.value);

    let quantSliders = [colorSlider, iterationSlider, smoothingSlider];
    let resetBtn = document.getElementById("resetCentroids");

    for (let s of quantSliders) {
        s.addEventListener("input", () => {
            // Update the variables based on ID
            if (s.id === "colorAmt") {
                colorAmt = Number(s.value);
                if (mode === "upload" && image) {
                    drawImage(image);
                } else {
                    newCentroidToggle = true;
                }
            }
            if (s.id === "iterations") {
                iterations = Number(s.value);
                if (mode === "upload" && image) {
                    drawImage(image);
                } else {
                    newCentroidToggle = true;
                }
            }
            if (s.id === "smoothing") smoothing = Number(s.value);
        });
    }

    quantCheck.addEventListener("input", function() {
        isQuantized = quantCheck.checked;
        showQuantUI(isQuantized);
        if (mode === "upload" && image) {
            drawImage(image);
        }
    })

    resetBtn.addEventListener("click", () => {
        newCentroidToggle = true;
        if (mode === "upload" && image) {
            drawImage(image);
        }
    });

    thresholdSlider.addEventListener("input", function () {
        threshold = MAX_BRIGHTNESS - Number(thresholdSlider.value);
        if (mode === "upload") {
            drawImage(image);
        }
    })

    function showQuantUI(bool) {
        if(bool) {
            colorSlider.style.display = "block";
            colorSliderLabel.style.display = "block";
            iterationSlider.style.display = "block";
            iterationSliderLabel.style.display = "block";
            resetBtn.style.display = "block";
            if(mode === "webcam") {
                smoothingSlider.style.display = "block";
                smoothingSliderLabel.style.display = "block";
                samplingRatioSlider.style.display = "block";
                samplingRatioLabel.style.display = "block";
            }
        } else {
            colorSlider.style.display = "none";
            colorSliderLabel.style.display = "none";
            iterationSlider.style.display = "none";
            iterationSliderLabel.style.display = "none";
            smoothingSlider.style.display = "none";
            smoothingSliderLabel.style.display = "none";
            samplingRatioSlider.style.display = "none";
            samplingRatioLabel.style.display = "none";
            resetBtn.style.display = "none";
        }
    }

    function showUI(bool) {
        if(bool) {
            quantCheck.style.display = "block";
            quantCheckLabel.style.display = "block";
        } else {
            quantCheck.style.display = "none";
            quantCheckLabel.style.display = "none";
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
})

function initCameraMode() {
    
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }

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

    showUI(false);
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
    showUI(true);
    canvas.style.display = "block";
    thresholdSlider.style.display = "block";
    thresholdLabel.style.display = "block";
});

//start
initUploadMode();

//render 
function render() {
    if (mode !== "webcam") {
        return;
    }

    ctx.drawImage(webcam, 0, 0, canvas.width, canvas.height);

    let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    let rgba = imageData.data;

    if(isQuantized){
        smallCtx.drawImage(webcam, 0, 0, smallCanvas.width, smallCanvas.height);
        let smallData = smallCtx.getImageData(0,0,smallCanvas.width,smallCanvas.height);
        let smallRGBA = smallData.data;

        kMeansQuantizeWebcam(smallRGBA, rgba, webcam.videoWidth, webcam.videoHeight, colorAmt, iterations);
    }
    pixelSort(simpleThreshold(rgba, webcam.videoWidth ,webcam.videoHeight ,threshold).data, rgba, webcam.videoWidth, webcam.videoHeight);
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
    pixelSort(simpleThreshold(rgba,image.width,image.height,threshold).data,rgba,image.width,image.height);

        if(isQuantized){
            kMeansQuantize(rgba, image.width, image.height, colorAmt, iterations);
        }

    ctx.putImageData(imageData,0,0);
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

function pixelSort(mask, rgba, w, h) {

    for (let row = 0; row < h; row++) {
        let rowStart = row * w * 4
        let rowEnd = rowStart + w * 4
        let startPos, endPos;
        let index = rowStart;

        while (index < rowEnd) {
            //find next "selected" pixel
            while (index < rowEnd && mask[index] <= 0 ) {
                index = index + 4;
            }
            startPos = index;
            //find next "culled" pixel or row end
            while (index < rowEnd && mask[index] > 0) {
                index = index + 4;
            }
            endPos = index;

            //create array of pixels with added perceived luminance (0.2126*R + 0.7152*G + 0.0722*B)
            let spanArr = [];
            for(let i = 0; i < (endPos - startPos) / 4; i++){
                let pixel = [];
                pixel[0] = rgba[startPos + i*4]; //r
                pixel[1] = rgba[startPos + i*4 + 1]; //g
                pixel[2] = rgba[startPos + i*4 + 2]; //b
                pixel[3] = rgba[startPos + i*4 + 3]; //a
                pixel[4] = rgba[startPos + i*4]*0.2126 + rgba[startPos + i*4 +1]*0.7152 + rgba[startPos + i*4 +2]*0.0722; // perceived luminance
                spanArr.push(pixel);
            }

            //sort by luminance
            spanArr.sort((a, b) => a[4] - b[4]);

            //put back pixels in sorted order
            for(let i = 0; i < (endPos - startPos) / 4; i++){
                rgba[startPos + i*4] = spanArr[i][0]; //r
                rgba[startPos + i*4 + 1] = spanArr[i][1]; //g
                rgba[startPos + i*4 + 2] = spanArr[i][2]; //b
                rgba[startPos + i*4 + 3] = spanArr[i][3]; //a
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

//legacy/dump

// function rotateImage(rgba, w, h) {
//     let output = new Uint8ClampedArray(rgba.length);
//     let outIndex = 0;
    
//     for(let y = 0; y < h ; y++) {
//         for(let x = 0; x < w; x++){
//             output[outIndex] = rgba[(((h - 1 - x)* w + y) * 4)];
//             output[outIndex + 1] = rgba[(((h - 1 - x)* w + y) * 4) + 1];
//             output[outIndex + 2] = rgba[(((h - 1 - x)* w + y) * 4) + 2];
//             output[outIndex + 3] = rgba[(((h - 1 - x)* w + y) * 4)+ 3];
//             outIndex += 4;
//         }
//     }
//     console.log(output.length)
//     console.log(output)
//     console.log(rgba);
//     return new ImageData(output, h, w);
// }

//wait for image to load and then start image processing operations

// terryImage.onload = () => {
//     const maxWidth = window.innerWidth * 0.8;
//     const maxHeight = window.innerHeight * 0.8;

//     const scale = Math.min(
//         maxWidth / terryImage.width,
//         maxHeight / terryImage.height
//     );

//     canvas.width = terryImage.width * scale;
//     canvas.height = terryImage.height * scale;

//     drawImage(terryImage);
// };


// //create the image and set the source. declare some variables and constants
// let terryImage = new Image();
// terryImage.src="media/city.jpg";
// let imageData, rgba;

//wait for image to load and then start image processing operations
// terryImage.onload = () => {
//     const maxWidth = window.innerWidth * 0.8;
//     const maxHeight = window.innerHeight * 0.8;

//     const scale = Math.min(
//         maxWidth / terryImage.width,
//         maxHeight / terryImage.height
//     );

//     canvas.width = terryImage.width * scale;
//     canvas.height = terryImage.height * scale;

//     drawImage(terryImage);
// };