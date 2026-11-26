"use client";

import React, { useEffect, useRef, useState } from "react";

export interface WaterRippleEffectProps {
	imageSrc: string;
	width?: number;
	height?: number;
	imageScale?: number;
	waveIntensity?: number;
	rippleIntensity?: number;
	animationSpeed?: number;
	hoverRippleMultiplier?: number;
	transitionSpeed?: number;
	waveFrequency?: number;
	rippleFrequency?: number;
	distortionAmount?: number;
	scale?: number;
	className?: string;
	containerClassName?: string;
	style?: React.CSSProperties;
	onHover?: () => void;
	onLeave?: () => void;
}

interface RippleDrop {
	x: number;
	y: number;
	birthTime: number;
	strength: number;
}

const MAX_RIPPLES = 8;

const VERTEX_SHADER_SOURCE = `
attribute vec2 a_position;
attribute vec2 a_texCoord;
varying vec2 v_texCoord;

void main() {
	v_texCoord = a_texCoord;
	gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SOURCE = `
precision mediump float;

uniform sampler2D u_texture;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_hover;
uniform float u_aspect;
uniform float u_waveIntensity;
uniform float u_rippleIntensity;
uniform float u_waveFrequency;
uniform float u_rippleFrequency;
uniform float u_distortionAmount;
uniform float u_imageScale;

// Ring buffer of recent ripple drop centers and ages
uniform vec3 u_ripples[8]; // x, y, age (in seconds, < 0 if inactive)

varying vec2 v_texCoord;

void main() {
	vec2 uv = v_texCoord;
	vec2 aspectUV = vec2(uv.x * u_aspect, uv.y);

	// 1. Ambient gentle water waves
	float wave1 = sin(aspectUV.x * u_waveFrequency + u_time * 1.4) * cos(aspectUV.y * (u_waveFrequency * 0.8) + u_time * 1.1);
	float wave2 = cos(aspectUV.x * (u_waveFrequency * 1.3) - u_time * 0.9) * sin(aspectUV.y * u_waveFrequency + u_time * 1.6);
	vec2 ambientDistortion = vec2(wave1, wave2) * u_waveIntensity;

	// 2. Continuous cursor wake displacement
	vec2 mouseAspect = vec2(u_mouse.x * u_aspect, u_mouse.y);
	float mouseDist = distance(aspectUV, mouseAspect);
	vec2 cursorDistortion = vec2(0.0);
	if (u_hover > 0.001) {
		float cursorWave = sin(mouseDist * u_rippleFrequency - u_time * 3.5) * exp(-mouseDist * 9.0);
		vec2 cursorDir = mouseDist > 0.001 ? normalize(aspectUV - mouseAspect) : vec2(0.0);
		cursorDistortion = cursorDir * cursorWave * u_rippleIntensity * u_hover;
	}

	// 3. Discrete propagating ripple rings from clicks & rapid movement
	vec2 ripplesDistortion = vec2(0.0);
	for (int i = 0; i < 8; i++) {
		float age = u_ripples[i].z;
		if (age >= 0.0 && age < 2.5) {
			vec2 centerAspect = vec2(u_ripples[i].x * u_aspect, u_ripples[i].y);
			float d = distance(aspectUV, centerAspect);
			// Expanding circular wave front
			float waveFront = age * 0.45;
			float distFromFront = abs(d - waveFront);
			if (distFromFront < 0.22) {
				float ringWave = sin(distFromFront * 28.0) * exp(-distFromFront * 16.0) * exp(-age * 1.4);
				vec2 dir = d > 0.001 ? normalize(aspectUV - centerAspect) : vec2(0.0);
				ripplesDistortion += dir * ringWave * (u_distortionAmount * 1.8);
			}
		}
	}

	vec2 totalOffset = ambientDistortion + cursorDistortion + ripplesDistortion;
	vec2 scaledUV = vec2(uv.x + totalOffset.x, (uv.y + totalOffset.y) / u_imageScale);
	vec2 finalUV = clamp(scaledUV, 0.001, 0.999);

	vec4 texColor = texture2D(u_texture, finalUV);
	vec4 topBg = vec4(0.082, 0.302, 0.235, 1.0);    // #154d3c
	vec4 bottomBg = vec4(0.059, 0.231, 0.173, 1.0); // #0f3b2c

	// Smoothly gradient the background downwards into #0f3b2c
	float bgGradient = smoothstep(0.40, 0.92, scaledUV.y);
	vec4 currentBg = mix(topBg, bottomBg, bgGradient);

	// Smoothly fade out the dot art into currentBg so the dots dissolve into the dark green
	float dotFade = smoothstep(0.96, 0.80, scaledUV.y);
	texColor = mix(currentBg, texColor, dotFade);

	// Subtle liquid specular highlight on wave crests, fading out completely at the bottom
	float waveHeight = (ambientDistortion.x + cursorDistortion.x + ripplesDistortion.x) * 15.0;
	float highlightFade = smoothstep(0.96, 0.72, scaledUV.y);
	vec3 highlight = vec3(0.85, 0.95, 0.90) * clamp(waveHeight, 0.0, 0.12) * highlightFade;

	gl_FragColor = vec4(texColor.rgb + highlight, texColor.a);
}
`;

function createShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
	const shader = gl.createShader(type);
	if (!shader) return null;
	gl.shaderSource(shader, source);
	gl.compileShader(shader);
	if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
		console.warn("Shader compile error:", gl.getShaderInfoLog(shader));
		gl.deleteShader(shader);
		return null;
	}
	return shader;
}

export default function WaterRippleEffect({
	imageSrc,
	width,
	height,
	imageScale = 0.78,
	waveIntensity = 0.006,
	rippleIntensity = 0.012,
	animationSpeed = 1.0,
	hoverRippleMultiplier = 4.0,
	transitionSpeed = 0.08,
	waveFrequency = 10.0,
	rippleFrequency = 20.0,
	distortionAmount = 0.008,
	scale = 1.0,
	className = "",
	containerClassName = "",
	style,
	onHover,
	onLeave,
}: WaterRippleEffectProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [webglSupported, setWebglSupported] = useState(true);

	useEffect(() => {
		const canvas = canvasRef.current;
		const container = containerRef.current;
		if (!canvas || !container) return;

		let gl: WebGLRenderingContext | null = null;
		try {
			gl = (canvas.getContext("webgl", { alpha: true, antialias: true }) ||
				canvas.getContext("experimental-webgl", { alpha: true, antialias: true })) as WebGLRenderingContext | null;
		} catch {
			gl = null;
		}

		if (!gl) {
			setWebglSupported(false);
			return;
		}

		const vertShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
		const fragShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);

		if (!vertShader || !fragShader) {
			setWebglSupported(false);
			return;
		}

		const program = gl.createProgram();
		if (!program) {
			setWebglSupported(false);
			return;
		}

		gl.attachShader(program, vertShader);
		gl.attachShader(program, fragShader);
		gl.linkProgram(program);

		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			console.warn("Program link error:", gl.getProgramInfoLog(program));
			setWebglSupported(false);
			return;
		}

		gl.useProgram(program);

		// Set up quad buffer: position (x, y) and texCoord (u, v)
		// Flip V coordinate so images are oriented right-side up
		const quadVertices = new Float32Array([
			// pos   // tex
			-1, -1,   0,  1,
			 1, -1,   1,  1,
			-1,  1,   0,  0,
			-1,  1,   0,  0,
			 1, -1,   1,  1,
			 1,  1,   1,  0,
		]);

		const buffer = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
		gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);

		const FSIZE = Float32Array.BYTES_PER_ELEMENT;
		const aPosition = gl.getAttribLocation(program, "a_position");
		const aTexCoord = gl.getAttribLocation(program, "a_texCoord");

		gl.enableVertexAttribArray(aPosition);
		gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, FSIZE * 4, 0);

		gl.enableVertexAttribArray(aTexCoord);
		gl.vertexAttribPointer(aTexCoord, 2, gl.FLOAT, false, FSIZE * 4, FSIZE * 2);

		// Uniform locations
		const uTime = gl.getUniformLocation(program, "u_time");
		const uMouse = gl.getUniformLocation(program, "u_mouse");
		const uHover = gl.getUniformLocation(program, "u_hover");
		const uAspect = gl.getUniformLocation(program, "u_aspect");
		const uWaveIntensity = gl.getUniformLocation(program, "u_waveIntensity");
		const uRippleIntensity = gl.getUniformLocation(program, "u_rippleIntensity");
		const uWaveFrequency = gl.getUniformLocation(program, "u_waveFrequency");
		const uRippleFrequency = gl.getUniformLocation(program, "u_rippleFrequency");
		const uDistortionAmount = gl.getUniformLocation(program, "u_distortionAmount");
		const uImageScale = gl.getUniformLocation(program, "u_imageScale");
		const uRipples = gl.getUniformLocation(program, "u_ripples");

		// Texture setup
		const texture = gl.createTexture();
		const image = new window.Image();
		image.crossOrigin = "anonymous";
		let isTextureLoaded = false;

		image.onload = () => {
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
			gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
			isTextureLoaded = true;
		};
		image.src = imageSrc;

		// Interactive state
		const mouse = { x: 0.5, y: 0.5, targetHover: 0, currentHover: 0 };
		const ripples: RippleDrop[] = [];

		const spawnRipple = (normX: number, normY: number, strength: number = 1.0) => {
			ripples.push({
				x: normX,
				y: normY,
				birthTime: performance.now() / 1000,
				strength,
			});
			if (ripples.length > MAX_RIPPLES) {
				ripples.shift();
			}
		};

		let lastPointerMoveTime = 0;
		const handlePointerMove = (e: PointerEvent) => {
			const rect = canvas.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;

			const isInside =
				e.clientX >= rect.left &&
				e.clientX <= rect.right &&
				e.clientY >= rect.top &&
				e.clientY <= rect.bottom;

			if (!isInside) {
				mouse.targetHover = 0;
				return;
			}

			const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
			const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
			mouse.x = normX;
			mouse.y = normY;
			mouse.targetHover = hoverRippleMultiplier;

			const now = performance.now();
			if (now - lastPointerMoveTime > 120) {
				spawnRipple(normX, normY, 0.7);
				lastPointerMoveTime = now;
			}
		};

		const handlePointerEnter = () => {
			mouse.targetHover = hoverRippleMultiplier;
			if (onHover) onHover();
		};

		const handlePointerLeave = () => {
			mouse.targetHover = 0;
			if (onLeave) onLeave();
		};

		const handlePointerDown = (e: PointerEvent) => {
			const rect = canvas.getBoundingClientRect();
			if (rect.width <= 0 || rect.height <= 0) return;

			const isInside =
				e.clientX >= rect.left &&
				e.clientX <= rect.right &&
				e.clientY >= rect.top &&
				e.clientY <= rect.bottom;

			if (!isInside) return;

			const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
			const normY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
			spawnRipple(normX, normY, 1.4);
		};

		window.addEventListener("pointermove", handlePointerMove, { passive: true });
		window.addEventListener("pointerdown", handlePointerDown, { passive: true });
		container.addEventListener("pointerenter", handlePointerEnter);
		container.addEventListener("pointerleave", handlePointerLeave);
		container.addEventListener("pointerdown", handlePointerDown);

		// Resize observer to maintain crisp canvas pixels
		let currentWidth = width || container.clientWidth || 300;
		let currentHeight = height || container.clientHeight || 150;

		const updateCanvasSize = (w: number, h: number) => {
			if (w <= 0 || h <= 0) return;
			currentWidth = w;
			currentHeight = h;
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			canvas.width = Math.round(w * dpr);
			canvas.height = Math.round(h * dpr);
			gl.viewport(0, 0, canvas.width, canvas.height);
		};

		updateCanvasSize(currentWidth, currentHeight);

		let resizeObserver: ResizeObserver | null = null;
		if (typeof ResizeObserver !== "undefined") {
			resizeObserver = new ResizeObserver((entries) => {
				for (const entry of entries) {
					if (entry.contentRect.width > 0 && entry.contentRect.height > 0) {
						updateCanvasSize(entry.contentRect.width, entry.contentRect.height);
					}
				}
			});
			resizeObserver.observe(container);
		}

		// Motion preference
		const motionQuery =
			typeof window !== "undefined" && typeof window.matchMedia === "function"
				? window.matchMedia("(prefers-reduced-motion: reduce)")
				: null;
		let isReducedMotion = motionQuery ? motionQuery.matches : false;
		const handleMotionChange = (e: MediaQueryListEvent) => {
			isReducedMotion = e.matches;
		};
		if (motionQuery && typeof motionQuery.addEventListener === "function") {
			motionQuery.addEventListener("change", handleMotionChange);
		}

		// Animation render loop
		let animationFrameId: number;
		const startTime = performance.now();

		const render = () => {
			const now = performance.now();
			const elapsed = isReducedMotion ? 0 : (now - startTime) / 1000;
			const effectiveTime = elapsed * animationSpeed;

			// Smooth hover transition
			mouse.currentHover += (mouse.targetHover - mouse.currentHover) * transitionSpeed;

			if (isTextureLoaded) {
				gl.clearColor(0.082, 0.302, 0.235, 1.0); // #154d3c
				gl.clear(gl.COLOR_BUFFER_BIT);

				gl.useProgram(program);

				const aspect = currentHeight > 0 ? currentWidth / currentHeight : 1.0;

				gl.uniform1f(uTime, effectiveTime);
				gl.uniform2f(uMouse, mouse.x, mouse.y);
				gl.uniform1f(uHover, mouse.currentHover);
				gl.uniform1f(uAspect, aspect);
				gl.uniform1f(uWaveIntensity, isReducedMotion ? 0 : waveIntensity);
				gl.uniform1f(uRippleIntensity, isReducedMotion ? 0 : rippleIntensity);
				gl.uniform1f(uWaveFrequency, waveFrequency);
				gl.uniform1f(uRippleFrequency, rippleFrequency);
				gl.uniform1f(uDistortionAmount, isReducedMotion ? 0 : distortionAmount);
				gl.uniform1f(uImageScale, imageScale);

				// Prepare ripple uniform array (8 vec3s: [x, y, age])
				const nowSec = now / 1000;
				const rippleUniformData = new Float32Array(MAX_RIPPLES * 3);
				for (let i = 0; i < MAX_RIPPLES; i++) {
					if (i < ripples.length) {
						const r = ripples[i];
						const age = nowSec - r.birthTime;
						rippleUniformData[i * 3 + 0] = r.x;
						rippleUniformData[i * 3 + 1] = r.y;
						rippleUniformData[i * 3 + 2] = age;
					} else {
						rippleUniformData[i * 3 + 2] = -1.0; // Inactive
					}
				}
				gl.uniform3fv(uRipples, rippleUniformData);

				gl.drawArrays(gl.TRIANGLES, 0, 6);
			}

			animationFrameId = requestAnimationFrame(render);
		};

		animationFrameId = requestAnimationFrame(render);

		return () => {
			cancelAnimationFrame(animationFrameId);
			window.removeEventListener("pointermove", handlePointerMove);
			window.removeEventListener("pointerdown", handlePointerDown);
			container.removeEventListener("pointerenter", handlePointerEnter);
			container.removeEventListener("pointerleave", handlePointerLeave);
			container.removeEventListener("pointerdown", handlePointerDown);
			if (motionQuery && typeof motionQuery.removeEventListener === "function") {
				motionQuery.removeEventListener("change", handleMotionChange);
			}
			if (resizeObserver) resizeObserver.disconnect();

			// Clean up WebGL resources
			if (gl) {
				gl.deleteBuffer(buffer);
				gl.deleteTexture(texture);
				gl.deleteProgram(program);
				gl.deleteShader(vertShader);
				gl.deleteShader(fragShader);
			}
		};
	}, [
		imageSrc,
		width,
		height,
		imageScale,
		waveIntensity,
		rippleIntensity,
		animationSpeed,
		hoverRippleMultiplier,
		transitionSpeed,
		waveFrequency,
		rippleFrequency,
		distortionAmount,
		scale,
		onHover,
		onLeave,
	]);

	if (!webglSupported) {
		// Graceful non-WebGL fallback
		return (
			<div
				ref={containerRef}
				className={`relative overflow-hidden ${containerClassName}`}
				style={{
					width: width ? `${width}px` : "100%",
					height: height ? `${height}px` : "100%",
					...style,
				}}
			>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img
					src={imageSrc}
					alt="Interactive background"
					className={`w-full h-full object-cover ${className}`}
				/>
			</div>
		);
	}

	return (
		<div
			ref={containerRef}
			className={`relative overflow-hidden ${containerClassName}`}
			style={{
				width: width ? `${width}px` : "100%",
				height: height ? `${height}px` : "100%",
				...style,
			}}
		>
			<canvas
				ref={canvasRef}
				className={`block w-full h-full ${className}`}
				style={{ transform: `scale(${scale})` }}
			/>
		</div>
	);
}
