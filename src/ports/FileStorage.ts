// PORT : ranger et relire le contenu des fichiers (disque local, stockage objet S3…).
export interface FileStorage {
  store(content: string): Promise<string>; // renvoie la clé du fichier
  read(key: string): Promise<string>;
}
