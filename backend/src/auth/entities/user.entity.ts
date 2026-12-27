import { Exclude } from 'class-transformer';

export class UserEntity {
  id!: string;
  email!: string;
  role!: string;
  fullName!: string;
  phone!: string | null;
  clinicName!: string | null;
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;

  @Exclude()
  passwordHash!: string;

  @Exclude()
  refreshToken?: string | null;

  constructor(partial: Partial<UserEntity>) {
    Object.assign(this, partial);
  }
}
