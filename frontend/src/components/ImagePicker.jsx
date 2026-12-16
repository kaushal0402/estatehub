import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState
} from 'react';

const MAX_IMAGES = 5;
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_BYTES = 1.2 * 1024 * 1024;
const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=800&q=80';
const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const allowedFileName = /\.(jpe?g|png|webp)$/i;

const getBase64Bytes = (dataUrl) => {
  const encoded = dataUrl.split(',')[1] || '';
  const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
  return Math.ceil(encoded.length * 3 / 4) - padding;
};

const encodeCanvas = (canvas) => {
  for (const quality of [0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (!dataUrl.startsWith('data:image/jpeg;base64,')) {
      throw new Error('Your browser could not convert this image to JPEG.');
    }
    if (getBase64Bytes(dataUrl) <= MAX_IMAGE_BYTES) return dataUrl;
  }
  throw new Error('Image is still larger than 1.2 MB after compression.');
};

const compressFile = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('Could not read this image file.'));
  reader.onload = () => {
    const image = new Image();
    image.onerror = () => reject(new Error('This image could not be opened. Please choose another image.'));
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) {
        reject(new Error('This image could not be opened. Please choose another image.'));
        return;
      }

      const scale = Math.min(1, 1024 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Could not prepare this image for upload.'));
        return;
      }

      try {
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(encodeCanvas(canvas));
      } catch {
        reject(new Error('Could not compress this image. Please choose another image.'));
      }
    };

    if (typeof reader.result !== 'string') {
      reject(new Error('Could not read this image file.'));
      return;
    }
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
});

const ImagePicker = forwardRef(({ images = [], onChange, onProcessingChange, disabled = false }, ref) => {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [processing, setProcessing] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const cameraRequestRef = useRef(0);
  const mountedRef = useRef(true);
  const atLimit = images.length >= MAX_IMAGES;
  const optionsDisabled = disabled || atLimit || processing;

  const stopCamera = useCallback(() => {
    cameraRequestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
    setCameraReady(false);
  }, []);

  useImperativeHandle(ref, () => ({ stopCamera }), [stopCamera]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (disabled || atLimit) stopCamera();
  }, [atLimit, disabled, stopCamera]);

  useEffect(() => {
    if (!cameraActive || !videoRef.current || !streamRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    videoRef.current.play().catch((playError) => {
      console.error('Unable to start camera preview:', playError);
      setCameraError('Could not start the camera preview. Please close and reopen the camera.');
    });
  }, [cameraActive]);

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not available in this browser. Use gallery upload or an image URL instead.');
      return;
    }

    const requestId = cameraRequestRef.current + 1;
    cameraRequestRef.current = requestId;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      if (
        !mountedRef.current ||
        requestId !== cameraRequestRef.current ||
        disabled ||
        images.length >= MAX_IMAGES
      ) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setCameraReady(false);
      setCameraActive(true);
    } catch (cameraAccessError) {
      if (!mountedRef.current || requestId !== cameraRequestRef.current) return;
      console.error('Unable to access camera:', cameraAccessError);
      setCameraError('Could not access the camera. Allow camera permission or use gallery upload or an image URL.');
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !cameraReady || !video.videoWidth || !video.videoHeight) {
      setCameraError('Camera is still starting. Please wait a moment and try again.');
      return;
    }

    try {
      const scale = Math.min(1, 1024 / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not prepare the camera photo.');

      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = encodeCanvas(canvas);
      onChange([...images, image]);
      setCameraError('');
      stopCamera();
    } catch (captureError) {
      console.error('Unable to capture photo:', captureError);
      setCameraError(captureError.message || 'Could not capture the photo. Please try again.');
    }
  };

  const handleFiles = async (event) => {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = '';
    setError('');

    const remaining = MAX_IMAGES - images.length;
    if (remaining <= 0) {
      setError('You can add up to 5 property photos.');
      return;
    }

    setProcessing(true);
    onProcessingChange?.(true);
    try {
      const nextImages = [...images];
      const errors = [];
      if (selectedFiles.length > remaining) {
        errors.push(`Only ${remaining} more image${remaining === 1 ? '' : 's'} can be added.`);
      }
      for (const file of selectedFiles.slice(0, remaining)) {
        if ((!allowedMimeTypes.includes(file.type) && !(file.type === '' && allowedFileName.test(file.name))) ||
            !allowedFileName.test(file.name)) {
          errors.push(`"${file.name}" is not a supported image. Choose a JPG, PNG, or WEBP file.`);
          continue;
        }
        if (file.size > MAX_FILE_BYTES) {
          errors.push(`"${file.name}" is larger than 15 MB. Choose a smaller image.`);
          continue;
        }

        try {
          nextImages.push(await compressFile(file));
        } catch (fileError) {
          errors.push(fileError.message);
        }
        if (!mountedRef.current) return;
      }
      if (!mountedRef.current) return;
      if (nextImages.length !== images.length) onChange(nextImages);
      setError(errors.join(' '));
    } finally {
      if (mountedRef.current) {
        setProcessing(false);
        onProcessingChange?.(false);
      }
    }
  };

  const addUrl = () => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl || trimmedUrl.length > 2048) {
      setError('Enter a valid HTTP(S) image URL no longer than 2048 characters.');
      return;
    }

    try {
      const parsedUrl = new URL(trimmedUrl);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('Invalid protocol');
      const normalizedUrl = parsedUrl.href;
      const isDuplicate = images.some((image) => {
        try {
          return new URL(image).href === normalizedUrl;
        } catch {
          return image === normalizedUrl;
        }
      });
      if (isDuplicate) {
        setError('This image URL has already been added.');
        return;
      }

      onChange([...images, normalizedUrl]);
      setUrl('');
      setError('');
    } catch {
      setError('Enter a valid HTTP(S) image URL no longer than 2048 characters.');
    }
  };

  const removeImage = (index) => {
    onChange(images.filter((_, imageIndex) => imageIndex !== index));
    setError('');
  };

  return (
    <div className="mb-4">
      <label className="form-label small fw-semibold">Property Images ({images.length}/{MAX_IMAGES})</label>
      <div className="small text-muted mb-2">The first image is used as the cover photo.</div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        <label className={`btn btn-outline-success mb-0 ${optionsDisabled ? 'disabled' : ''}`}>
          <i className="bi bi-images me-1"></i>Choose from gallery
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/jpg,image/png,image/webp"
            multiple
            className="visually-hidden"
            onChange={handleFiles}
            disabled={optionsDisabled}
            aria-label="Choose property images from gallery"
          />
        </label>

        {!cameraActive ? (
          <button type="button" className="btn btn-outline-success" onClick={startCamera} disabled={optionsDisabled}>
            <i className="bi bi-camera me-1"></i>Open camera
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-success" onClick={capturePhoto} disabled={!cameraReady || disabled}>
              <i className="bi bi-camera-fill me-1"></i>Capture photo
            </button>
            <button type="button" className="btn btn-outline-secondary" onClick={stopCamera}>
              Cancel camera
            </button>
          </>
        )}
      </div>

      {cameraError && <div className="text-danger small mb-2" role="alert">{cameraError}</div>}
      {cameraActive && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          onCanPlay={() => setCameraReady(true)}
          className="d-block mb-3 rounded-3 border shadow-sm"
          style={{ maxHeight: '320px', maxWidth: '100%' }}
        />
      )}

      <div className="input-group mb-2">
        <input
          type="url"
          className="form-control"
          placeholder="https://example.com/property-image.jpg"
          value={url}
          maxLength={2048}
          onChange={(event) => {
            setUrl(event.target.value);
            setError('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault();
          }}
          disabled={optionsDisabled}
          aria-label="Property image URL"
        />
        <button type="button" className="btn btn-outline-success" onClick={addUrl} disabled={optionsDisabled}>
          Add URL
        </button>
      </div>

      {processing && <div className="small text-muted mb-2">Compressing selected images...</div>}
      {error && <div className="text-danger small mb-2" role="alert">{error}</div>}

      {images.length ? (
        <div className="d-flex flex-wrap gap-3 mt-3">
          {images.map((image, index) => (
            <div key={`${image.slice(-24)}-${index}`} className="position-relative">
              <img
                src={image}
                alt={`Property photo ${index + 1}`}
                className="rounded-3 border object-fit-cover shadow-sm"
                style={{ width: '150px', height: '110px' }}
                onError={(event) => {
                  event.currentTarget.onerror = null;
                  event.currentTarget.src = DEFAULT_IMAGE;
                }}
              />
              {index === 0 && (
                <span className="badge text-bg-success position-absolute bottom-0 start-0 m-1">Cover</span>
              )}
              <button
                type="button"
                className="btn btn-sm btn-danger position-absolute top-0 end-0 m-1"
                onClick={() => removeImage(index)}
                disabled={disabled || processing}
                aria-label={`Remove property photo ${index + 1}`}
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="small text-muted mt-2">No photos added. The default photo will be used.</div>
      )}
    </div>
  );
});

ImagePicker.displayName = 'ImagePicker';

export default ImagePicker;
