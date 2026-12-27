import { Exclude } from 'class-transformer';

export class UserEntity {
  id!: string;
  email!: string;
  role!: string;
  firstName!: string;
  lastName!: string;
  isActive!: boolean;
  createdAt!: Date;

  @Exclude()
  passwordHash!: string;

  @Exclude()
  refreshToken?: string;

  constructor(partial: Partial<UserEntity>) {
    Object.assign(this, partial);
  }
}
