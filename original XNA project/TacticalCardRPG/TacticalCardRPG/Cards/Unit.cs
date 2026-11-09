using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement.GameObjects;
using GameManagement;
using CardBluePrints;
using UI;
using System.Collections.Generic;

namespace TacticalCardRPG.Cards
{
    public class Unit : Equipable
    {
        enum AttackType
        {
            Stealth,
            Ranged,
            Melee
        };

        public int health, maxhealth;
        public int Stealth, Ranged, Melee;

        public Unit(string assetName, string Name, int food, int wood, int metal, int ap, int foodcost, int woodcost, int metalcost, int Stealth, int Ranged, int Melee, int Health, int units, int buildings)
            : base(assetName, Name, food, wood, metal, ap, foodcost, woodcost, metalcost, units, buildings)
        {
            this.Stealth = Stealth;
            this.Ranged = Ranged;
            this.Melee = Melee;
            this.health = this.maxhealth = Health;
        }


        public void HealthDown(int damage)
        {
            health -= damage;
            if (health < 0) health = 0;
        }

        public int GetRanged()
        {
            return Math.Max(0, Ranged);
        }
        public int GetStealth()
        {
            return Math.Max(0, Stealth);
        }
        public int GetMelee()
        {
            return Math.Max(0, Melee);
        }
        public int GetHealth()
        {
            return health;
        }
        public int GetMaxHealth()
        {
            return maxhealth;
        }
        public void RemoveBonuses()
        {
            foreach (CardBonus b in this.bonuses)
                b.UndoBonus();
        }
        public WindowObjectTable StatsTable(bool showname = true)
        {
            List<WindowObject> l = new List<WindowObject>();
            if(showname)l.Add(new TextWindowObject("Stats:"));
            if (this.GetMaxHealth() > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_health2", 1), new TextWindowObject(": " +
                    ( (this.GetHealth()!=this.GetMaxHealth()) ?this.GetHealth()+"/"+this.GetMaxHealth():""+this.GetMaxHealth())) }).makeTable(false));
            if (this.GetStealth() > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_stealth2", 1), new TextWindowObject(": " + this.GetStealth()) }).makeTable(false));
            if (this.GetMelee() > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_melee2", 1), new TextWindowObject(": " + this.GetMelee()) }).makeTable(false));
            if (this.GetRanged() > 0) l.Add((new WindowObject[2] { new ImageWindowObject("icon_ranged2", 1), new TextWindowObject(": " + this.GetRanged()) }).makeTable(false));
            return new WindowObjectTable(l.ToArray().makeArray());
        }
        public WindowObjectTable SquareStatsTable(bool showname = true)
        {
            WindowObjectTable h = null, s = null, m = null, r = null;
            if (this.GetMaxHealth() > 0) h = (new WindowObject[2] { new ImageWindowObject("icon_health2", 1), new TextWindowObject(": " +
                    ( (this.GetHealth()!=this.GetMaxHealth()) ?this.GetHealth()+"/"+this.GetMaxHealth():""+this.GetMaxHealth())) }).makeTable(false);
            if (this.GetStealth() > 0) s = (new WindowObject[2] { new ImageWindowObject("icon_stealth2", 1), new TextWindowObject(": " + this.GetStealth()) }).makeTable(false);
            if (this.GetMelee() > 0) m = (new WindowObject[2] { new ImageWindowObject("icon_melee2", 1), new TextWindowObject(": " + this.GetMelee()) }).makeTable(false);
            if (this.GetRanged() > 0) r = (new WindowObject[2] { new ImageWindowObject("icon_ranged2", 1), new TextWindowObject(": " + this.GetRanged()) }).makeTable(false);
            WindowObjectTable[] t = new WindowObjectTable[] { h, s, m, r };
            WindowObject[,] x = new WindowObject[2,2];
            int counter = 0;
            foreach(WindowObjectTable tab in t)
                if(tab!=null){x[counter/2,counter%2]=tab; counter++;}
            return new WindowObjectTable(x);
        }
        public int? distance(Card c)
        {
            Point? ownPlace = PlayingMode.cardField.GridPlaceOfCard(this);
            Point? cardPlace = PlayingMode.cardField.GridPlaceOfCard(c);
            if (ownPlace == null || cardPlace == null)
                return null;
            return Math.Abs(ownPlace.Value.X - cardPlace.Value.X) + Math.Abs(ownPlace.Value.Y - cardPlace.Value.Y);
        }
    }
}
