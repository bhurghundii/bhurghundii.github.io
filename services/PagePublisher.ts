import * as ejs from 'ejs';
import * as fs from 'fs';
import * as path from 'path';
import ArticleModel from './models/ArticleModel';
import WorkModel from './models/WorkModel';

class PagePublisher {
  public static publishPage(page: string, updates: ArticleModel[] = []) {
    switch (page) {
      case 'contact':
        PagePublisher.publishContact();
        break;
      default:
        PagePublisher.publishIndex(updates);
    }
  }

  /**
   * Builds `index` page template file.
   *
   * @param updates - Posts from `_now`, newest first.
   */
  public static publishIndex(updates: ArticleModel[] = []) {
    const TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/index.ejs'));
    const DIST_PATH: string = path.join(__dirname, '../app/public/index.html');
    fs.writeFileSync(DIST_PATH, ejs.render(String(TEMPLATE), { updates }));
  }

  /**
   * Builds `articles` page template file.
   */
  public static publishArticles(articles: ArticleModel[]) {
    const TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/articles.ejs'));
    const DIST_PATH: string = path.join(__dirname, '../app/public/articles.html');
    fs.writeFileSync(DIST_PATH, ejs.render(String(TEMPLATE), { articles }));
  }

  /**
   * Builds `works` page template file.
   */
  public static publishWorks(works: WorkModel[]) {
    const TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/works.ejs'));
    const DIST_PATH: string = path.join(__dirname, '../app/public/works.html');
    fs.writeFileSync(DIST_PATH, ejs.render(String(TEMPLATE), { works }));
  }

  /**
   * Builds `contact` page template file.
   */
  public static publishContact() {
    const TEMPLATE: Buffer = fs.readFileSync(path.join(__dirname, '../app/templates/contact.ejs'));
    const DIST_PATH: string = path.join(__dirname, '../app/public/contact.html');
    fs.writeFileSync(DIST_PATH, ejs.render(String(TEMPLATE)));
  }
}

export default PagePublisher;
