import { env, SamModel, AutoProcessor, RawImage, Tensor } from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.14.0';

// Configure environment - try local first, fallback to remote if needed
env.allowLocalModels = true;
env.allowRemoteModels = true; // Allow fallback to remote if local fails
env.localModelPath = `${self.location.origin}/`;
env.backends.onnx.wasm.numThreads = 1;

// Enable caching for transformers.js
env.useBrowserCache = true;
env.useCache = true;

// We adopt the singleton pattern to enable lazy-loading of the model and processor.
export class SegmentAnythingSingleton {
    static model_id = 'slimsam-77-uniform'; // Will try local first, then remote
    static model;
    static processor;
    static quantized = true;
    static cache_name = 'sam-model-cache-v1';

    static async getInstance(progressCallback) {
        if (!this.model) {
            try {
                console.log('Loading model from:', env.localModelPath + this.model_id);
                
                // Report progress
                if (progressCallback) {
                    progressCallback({ status: 'loading', progress: 0, message: 'Loading model...' });
                }

                this.model = SamModel.from_pretrained(this.model_id, {
                    quantized: this.quantized,
                    progress_callback: (progress) => {
                        if (progressCallback && progress.status === 'progress') {
                            const percent = Math.round((progress.loaded / progress.total) * 100);
                            progressCallback({ 
                                status: 'downloading', 
                                progress: percent, 
                                message: `Downloading model: ${percent}%` 
                            });
                        }
                    }
                });
            } catch (error) {
                console.error('Failed to load local model, trying remote:', error);
                // If local fails, try remote model
                this.model = SamModel.from_pretrained('Xenova/' + this.model_id, {
                    quantized: this.quantized,
                    progress_callback: (progress) => {
                        if (progressCallback && progress.status === 'progress') {
                            const percent = Math.round((progress.loaded / progress.total) * 100);
                            progressCallback({ 
                                status: 'downloading', 
                                progress: percent, 
                                message: `Downloading model: ${percent}%` 
                            });
                        }
                    }
                });
            }
        }
        if (!this.processor) {
            try {
                if (progressCallback) {
                    progressCallback({ status: 'loading', progress: 50, message: 'Loading processor...' });
                }
                this.processor = AutoProcessor.from_pretrained(this.model_id);
            } catch (error) {
                console.error('Failed to load local processor, trying remote:', error);
                this.processor = AutoProcessor.from_pretrained('Xenova/' + this.model_id);
            }
        }

        if (progressCallback) {
            progressCallback({ status: 'ready', progress: 100, message: 'Model ready!' });
        }

        return Promise.all([this.model, this.processor]);
    }
}


// State variables
let image_embeddings = null;
let image_inputs = null;
let ready = false;

self.onmessage = async (e) => {
    console.log('Worker received message:', e.data.type);
    
    const { type, data } = e.data;
    
    // Handle preload request
    if (type === 'preload') {
        self.postMessage({
            type: 'preload_status',
            data: { status: 'loading', progress: 0, message: 'Starting model preload...' }
        });
        
        const [model, processor] = await SegmentAnythingSingleton.getInstance((progress) => {
            self.postMessage({
                type: 'preload_status',
                data: progress
            });
        });
        
        if (!ready) {
            ready = true;
            self.postMessage({
                type: 'ready',
            });
        }
        
        self.postMessage({
            type: 'preload_complete',
            data: { message: 'Model preloaded and cached successfully!' }
        });
        return;
    }
    
    const [model, processor] = await SegmentAnythingSingleton.getInstance();
    if (!ready) {
        // Indicate that we are ready to accept requests
        ready = true;
        self.postMessage({
            type: 'ready',
        });
    }
    if (type === 'reset') {
        image_inputs = null;
        image_embeddings = null;

    } else if (type === 'segment') {
        console.log('Starting segment process'); // Add this
        // Indicate that we are starting to segment the image
        self.postMessage({
            type: 'segment_result',
            data: 'start',
        });

        // Read the image and recompute image embeddings
        const image = await RawImage.read(e.data.data);
        image_inputs = await processor(image);
        image_embeddings = await model.get_image_embeddings(image_inputs)

        // Indicate that we have computed the image embeddings, and we are ready to accept decoding requests
        self.postMessage({
            type: 'segment_result',
            data: 'done',
        });

    } else if (type === 'decode') {
        console.log('Starting decode process'); // Add this
        // Prepare inputs for decoding
        const reshaped = image_inputs.reshaped_input_sizes[0];
        const points = data.map(x => [x.point[0] * reshaped[1], x.point[1] * reshaped[0]])
        const labels = data.map(x => BigInt(x.label));

        const input_points = new Tensor(
            'float32',
            points.flat(Infinity),
            [1, 1, points.length, 2],
        )
        const input_labels = new Tensor(
            'int64',
            labels.flat(Infinity),
            [1, 1, labels.length],
        )

        // Generate the mask
        const outputs = await model({
            ...image_embeddings,
            input_points,
            input_labels,
        })

        // Post-process the mask
        const masks = await processor.post_process_masks(
            outputs.pred_masks,
            image_inputs.original_sizes,
            image_inputs.reshaped_input_sizes,
        );

        console.log('Sending decode result'); // Add this
        // Send the result back to the main thread
        self.postMessage({
            type: 'decode_result',
            data: {
                mask: RawImage.fromTensor(masks[0][0]),
                scores: outputs.iou_scores.data,
            },
        });
    }
}
