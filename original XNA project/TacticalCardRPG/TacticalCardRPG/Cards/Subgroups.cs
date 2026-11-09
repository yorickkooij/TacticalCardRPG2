using System;
using Microsoft.Xna.Framework;
using Microsoft.Xna.Framework.Graphics;
using GameManagement.GameObjects;
using GameManagement;
using TacticalCardRPG.TurnManagement;

namespace TacticalCardRPG.Cards
{
    public class FieldCard : Card
    {
        public FieldCard(string assetName, string Name, int food, int wood, int metal, int ap, int foodcost, int woodcost, int metalcost, int maxunits, int maxbuildings)
            : base(assetName, Name, food, wood, metal, ap, foodcost, woodcost, metalcost, maxunits, maxbuildings)
        {
            Units = new Unit[maxunits];
            Buildings = new Building[maxbuildings];
        }

        public Unit[] Units;
        public Building[] Buildings;

        public bool RemoveCard(Equipable c)
        {
            if (!Contains(c))
                return false;
            else if (!c.CanRemoveFrom(this))
                return false;

            if (c is Unit)
                for (int i = 0; i < Units.Length; i++)
                    if (Units[i] == c) Units[i] = null;
            if (c is Building)
                for (int i = 0; i < Buildings.Length; i++)
                    if (Units[i] == c) Buildings[i] = null;

            return true;
        }
        public bool CanAddCard(Card c)
        {
            if (c.Owner == null) c.Owner = Owner;
            if (c.Owner != Owner) return false;
            if (c == null) return false;
            if (c is Unit)
                if (UnitCount >= UnitCapacity)
                    return false;
            if (c is Building)
                if (BuildingCount >= BuildingCapacity)
                    return false;
            if (!c.CanDropOn(this))
                return false;
            return true;
        }
        public bool Addcard(Card c)
        {
            if (!CanAddCard(c))
                return false;
            if (c is Unit)
            {
                for (int i = 0; i < Units.Length; i++)
                {
                    if (Units[i] == null)
                    {
                        Units[i] = c as Unit;
                        (c as Equipable).PlacedOn = this;
                        SetMaxUnits(this.UnitCapacity);
                        SetMaxBuildings(this.BuildingCapacity);
                        return true;
                    }
                }
                return false;
            }
            if (c is Building)
            {
                for (int i = 0; i < Buildings.Length; i++)
                {
                    if (Buildings[i] == null)
                    {
                        Buildings[i] = c as Building;
                        (c as Building).PlacedOn = this;
                        SetMaxUnits(this.UnitCapacity);
                        SetMaxBuildings(this.BuildingCapacity);
                        return true;
                    }
                }
                return false;
            }
            return false;
        }

        public int UnitCount
        {
            get
            {
                int result = 0;
                for (int i = 0; i < Units.Length; i++)
                {
                    if (Units[i] != null)
                    {
                        result++;
                    }
                }
                return result;
            }
        }

        public int BuildingCount
        {
            get
            {
                int result = 0;
                for (int i = 0; i < Buildings.Length; i++)
                {
                    if (Buildings[i] != null)
                    {
                        result++;
                    }
                }
                return result;
            }
        }

        public bool SetMaxUnits(int value)
        {
            if (value < UnitCount)
                return false;

            Unit[] newlist = new Unit[value];
            int counter = 0;
            for (int i = 0; i < Units.Length; i++)
            {
                if (Units[i] != null)
                {
                    newlist[counter] = Units[i];
                    counter++;
                }
            }
            Units = newlist;
            return true;
        }

        public bool SetMaxBuildings(int value)
        {
            if (value < BuildingCount)
                return false;

            Building[] newlist = new Building[value];
            int counter = 0;
            for (int i = 0; i < Buildings.Length; i++)
            {
                if (Buildings[i] != null)
                {
                    newlist[counter] = Buildings[i];
                    counter++;
                }
            }
            Buildings = newlist;
            return true;
        }

        public bool Contains(Card c)
        {
            for (int i = 0; i < Buildings.Length; i++)
            {
                if (Buildings[i] == c)
                    return true;
            }
            for (int i = 0; i < Units.Length; i++)
            {
                if (Units[i] == c)
                    return true;
            }
            return false;
        }
        public bool Contains(string s)
        {
            for (int i = 0; i < Buildings.Length; i++)
            {
                if (Buildings[i] != null && Buildings[i].Name == s)
                    return true;
            }
            for (int i = 0; i < Units.Length; i++)
            {
                if (Units[i] != null && Units[i].Name == s)
                    return true;
            }
            return false;
        }
        public Card GetContainedCard(string s)
        {
            for (int i = 0; i < Buildings.Length; i++)
            {
                if (Buildings[i] != null && Buildings[i].Name == s)
                    return Buildings[i];
            }
            for (int i = 0; i < Units.Length; i++)
            {
                if (Units[i] != null && Units[i].Name == s)
                    return Units[i];
            }
            return null;
        }
    }
    public class Equipable : Card
    {
        public FieldCard PlacedOn;

        public Equipable(string assetName, string Name, int food, int wood, int metal, int ap, int foodcost, int woodcost, int metalcost, int units, int buildings)
            : base(assetName, Name, food, wood, metal, ap, foodcost, woodcost, metalcost, units, buildings)
        {
        }
        public virtual void FightBonus(Card c)
        {
        }

        public virtual bool CanRemoveFrom(Card c)
        {
            return true;
        }
    }
}
