-- Pages relevées chaque lundi à 7 h (Paris) par la fonction « releve » (cron « releve-hebdo », 0 6 * * 1 UTC).
insert into sources_catalogue(site,url,produit,libelle,quantite,prix_ttc,tva) values
('baristadiscount.com','https://baristadiscount.com/en/25180-boisson-vegetale-davoine-barista-500lm-x-10-oatly.html','avoine_barista','Oatly Barista 10 × 50 cl',5,true,0.055),
('hellopro.fr','https://www.hellopro.fr/betik-ecoline-1000-unites-gobelet-boissons-chaudes-carton-blanc-80-mm-240-ml-blanc-en-carton-1011039-2019015-19517122-produit.html','gobelet_8oz','Betik Ecoline 240 ml × 1 000',1,false,0.20),
('cafe-dosette.com','https://www.cafe-dosette.com/malongo-cafe-en-grains-petits-producteurs-100-arabica-1kg-p-2569.html','cafe_grains','Malongo Petits Producteurs grains 1 kg',1,true,0.055),
('maxicoffee.com','https://maxicoffee.com/en-eu/houten-ground-chocolate-gold-1kg-p-155943.html','chocolat_poudre','Van Houten Gold 1 kg',1,true,0.055);
