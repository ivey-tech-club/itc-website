import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import WaterRippleEffect from "./WaterRippleEffect";
import ReferenceHero from "../ReferenceHero";

describe("WaterRippleEffect component", () => {
	it("renders fallback image gracefully in environments without WebGL", () => {
		const { container } = render(
			<WaterRippleEffect
				imageSrc="/ivey-building-halftone-hero-monitor.png"
				className="test-ripple"
			/>
		);

		const img = container.querySelector("img");
		expect(img).not.toBeNull();
		expect(img?.getAttribute("src")).toBe("/ivey-building-halftone-hero-monitor.png");
	});

	it("renders canvas element when WebGL context is available", () => {
		const mockGl = {
			createShader: vi.fn().mockReturnValue({}),
			shaderSource: vi.fn(),
			compileShader: vi.fn(),
			getShaderParameter: vi.fn().mockReturnValue(true),
			createProgram: vi.fn().mockReturnValue({}),
			attachShader: vi.fn(),
			linkProgram: vi.fn(),
			getProgramParameter: vi.fn().mockReturnValue(true),
			useProgram: vi.fn(),
			createBuffer: vi.fn().mockReturnValue({}),
			bindBuffer: vi.fn(),
			bufferData: vi.fn(),
			getAttribLocation: vi.fn().mockReturnValue(0),
			enableVertexAttribArray: vi.fn(),
			vertexAttribPointer: vi.fn(),
			getUniformLocation: vi.fn().mockReturnValue({}),
			createTexture: vi.fn().mockReturnValue({}),
			bindTexture: vi.fn(),
			pixelStorei: vi.fn(),
			texImage2D: vi.fn(),
			texParameteri: vi.fn(),
			clearColor: vi.fn(),
			clear: vi.fn(),
			uniform1f: vi.fn(),
			uniform2f: vi.fn(),
			uniform3fv: vi.fn(),
			drawArrays: vi.fn(),
			viewport: vi.fn(),
			deleteBuffer: vi.fn(),
			deleteTexture: vi.fn(),
			deleteProgram: vi.fn(),
			deleteShader: vi.fn(),
			COLOR_BUFFER_BIT: 16384,
			TRIANGLES: 4,
			VERTEX_SHADER: 35633,
			FRAGMENT_SHADER: 35632,
			COMPILE_STATUS: 35713,
			LINK_STATUS: 35714,
			ARRAY_BUFFER: 34962,
			STATIC_DRAW: 35044,
			FLOAT: 5126,
			TEXTURE_2D: 3553,
			RGBA: 6408,
			UNSIGNED_BYTE: 5121,
			CLAMP_TO_EDGE: 33071,
			LINEAR: 9729,
			TEXTURE_WRAP_S: 10242,
			TEXTURE_WRAP_T: 10243,
			TEXTURE_MIN_FILTER: 10241,
			TEXTURE_MAG_FILTER: 10240,
			UNPACK_FLIP_Y_WEBGL: 37440,
		};

		const getContextSpy = vi
			.spyOn(HTMLCanvasElement.prototype, "getContext")
			.mockImplementation((contextId) => {
				if (contextId === "webgl" || contextId === "experimental-webgl") {
					return mockGl as unknown as WebGLRenderingContext;
				}
				return null;
			});

		const { container } = render(
			<WaterRippleEffect
				imageSrc="/ivey-building-halftone-hero-monitor.png"
				className="test-ripple"
			/>
		);

		expect(container.querySelector("canvas")).not.toBeNull();
		getContextSpy.mockRestore();
	});
});

describe("ReferenceHero with WaterRippleEffect", () => {
	it("renders the hero wordmark, copy, team photo, and ripple layer", () => {
		const { container } = render(<ReferenceHero />);

		expect(container.querySelector(".reference-hero__ripple")).not.toBeNull();
		expect(container.querySelector(".reference-hero__photo")).not.toBeNull();
		expect(container.querySelector("#reference-hero-title")).toHaveTextContent("itc");
		expect(screen.getByText("IVEY TECH CLUB")).toBeInTheDocument();
		expect(screen.getByRole("link", { name: /view events/i })).toBeInTheDocument();
		expect(screen.getAllByRole("link", { name: /become a member/i })).toHaveLength(2);
	});
});
