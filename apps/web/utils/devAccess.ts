// 开发人员后门工具
export class DevAccess {
  private static readonly DEV_TOKEN = 'love_song_dev_2024';
  private static readonly STORAGE_KEY = 'dev_access_token';

  // 启用开发者模式
  static enable(): void {
    if (typeof window === 'undefined') return;
    
    try {
      localStorage.setItem(this.STORAGE_KEY, this.DEV_TOKEN);
      console.log('%c🔓 开发者模式已启用', 'color: green; font-size: 16px; font-weight: bold;');
      console.log('%c请刷新页面以生效', 'color: orange; font-size: 14px;');
    } catch (error) {
      console.error('无法启用开发者模式:', error);
    }
  }

  // 禁用开发者模式
  static disable(): void {
    if (typeof window === 'undefined') return;
    
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      console.log('%c🔒 开发者模式已禁用', 'color: red; font-size: 16px; font-weight: bold;');
      console.log('%c请刷新页面以生效', 'color: orange; font-size: 14px;');
    } catch (error) {
      console.error('无法禁用开发者模式:', error);
    }
  }

  // 检查开发者模式状态
  static isEnabled(): boolean {
    if (typeof window === 'undefined') return false;
    
    try {
      const token = localStorage.getItem(this.STORAGE_KEY);
      return token === this.DEV_TOKEN;
    } catch {
      return false;
    }
  }

  // 获取当前状态
  static status(): void {
    const enabled = this.isEnabled();
    console.log(`%c开发者模式状态: ${enabled ? '已启用' : '已禁用'}`, 
      `color: ${enabled ? 'green' : 'red'}; font-size: 14px;`);
  }
}

// 在全局对象上暴露工具，方便开发人员使用
if (typeof window !== 'undefined') {
  (window as any).DevAccess = DevAccess;
}