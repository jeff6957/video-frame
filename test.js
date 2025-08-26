class FramePlayer {
  constructor() {
    this.imgElement = document.getElementById("img");
    this.videoElement = document.getElementById("video");
    this.canvasElement = document.getElementById("canvas");
    this.canvasContext = this.canvasElement.getContext("2d");
    this.scrollController = document.getElementById("scrollController");

    this.totalFrames = 0;
    this.cachedFrames = new Map();
    this.isReady = false;
    this.fps = 60;

    this.init();
  }

  init() {
    this.videoElement.addEventListener("loadedmetadata", () => {
      this.canvasElement.width = this.videoElement.videoWidth;
      this.canvasElement.height = this.videoElement.videoHeight;
      this.totalFrames = Math.floor(this.videoElement.duration * this.fps);
      this.isReady = true;

      // 根据总帧数设置滚动区域高度
      this.setScrollHeightByFrames();

      this.updateFrame(); // 初始化第一帧
    });

    this.bindEvents();
  }

  // 根据视频总帧数设置滚动区域高度
  setScrollHeightByFrames() {
    // 可以不设置那么高，滚动的时候会帧跳的快
    // const height =  window.innerWidth * (this.videoElement.videoHeight / this.videoElement.videoWidth)

    // 计算总高度
    // const scrollHeight = this.totalFrames * height;

    const viewportHeight = window.innerHeight;
    const scrollHeight = viewportHeight * 5;
    this.scrollController.style.height = `${scrollHeight}px`;
  }

  // 按需提取特定帧
  async getFrame(frameIndex) {
    // 如果已缓存则直接返回
    if (this.cachedFrames.has(frameIndex)) {
      return this.cachedFrames.get(frameIndex);
    }

    // 计算时间点
    const time = frameIndex / this.fps;

    // 跳转到指定时间
    this.videoElement.currentTime = time;

    // 等待帧准备好
    return new Promise((resolve, reject) => {
      const onSeeked = () => {
        try {
          this.canvasContext.drawImage(
            this.videoElement,
            0,
            0,
            this.canvasElement.width,
            this.canvasElement.height
          );

          const dataURL = this.canvasElement.toDataURL("image/jpeg", 0.8);
          this.cachedFrames.set(frameIndex, dataURL);
          resolve(dataURL);
        } catch (error) {
          reject(error);
        }

        this.videoElement.removeEventListener("seeked", onSeeked);
      };

      const onError = () => {
        reject(new Error("Video seek error"));
        this.videoElement.removeEventListener("seeked", onSeeked);
        this.videoElement.removeEventListener("error", onError);
      };

      this.videoElement.addEventListener("seeked", onSeeked);
      this.videoElement.addEventListener("error", onError);

      // 超时处理
      setTimeout(() => {
        reject(new Error("Frame extraction timeout"));
        this.videoElement.removeEventListener("seeked", onSeeked);
        this.videoElement.removeEventListener("error", onError);
      }, 5000);
    });
  }

  async updateFrame() {
    if (!this.isReady) return;

    const frameIndex = this.getCurrentFrame();

    try {
      const frameData = await this.getFrame(frameIndex);
      this.imgElement.src = frameData;
    } catch (error) {
      console.error("获取帧失败:", error);
    }
  }

  getCurrentFrame() {
    if (!this.isReady || this.totalFrames === 0) return 0;

    const scrollPosition = window.scrollY;
    const maxScroll = document.body.scrollHeight - window.innerHeight;

    // 防止除零错误
    if (maxScroll <= 0) return 0;

    const scrollFraction = Math.min(1, Math.max(0, scrollPosition / maxScroll));
    return Math.floor(scrollFraction * (this.totalFrames - 1));
  }

  bindEvents() {
    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          this.updateFrame();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll);

    // 初始调用一次确保显示第一帧
    this.updateFrame();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new FramePlayer();
});
