-- Ejecutar una sola vez sobre la base de datos de la aplicación.
-- La columna Articulo.codigo_carta debe existir; el importador ya la utiliza.
CREATE TABLE Variante (
  id INT NOT NULL AUTO_INCREMENT,
  id_articulo INT NOT NULL,
  id_rubro INT NOT NULL,
  nombre VARCHAR(255) NOT NULL,
  independiente TINYINT(1) NOT NULL DEFAULT 0,
  no_procesa TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_variante_articulo (id_articulo, id_rubro),
  CONSTRAINT fk_variante_articulo
    FOREIGN KEY (id_articulo, id_rubro) REFERENCES Articulo (id, id_rubro)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
